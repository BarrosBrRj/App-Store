import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Save,
  CheckCircle,
  FileEdit,
  Tag,
  FolderTree,
  DollarSign,
  Image as ImageIcon,
  Send,
  X,
  Upload,
  Plus,
  Trash2,
  AlertCircle,
  Layers,
  HardDrive,
  GitBranch,
  ExternalLink,
  Eye,
  RefreshCw,
  Download,
} from 'lucide-react';
import { AppItem, AppType, PricingType, AppStatus } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Input } from '../../design-system/Input';
import { Textarea } from '../../design-system/Textarea';
import { Badge } from '../../design-system/Badge';
import { processUploadedImage } from '../../lib/imageUtils';

interface EditAppModalProps {
  app: AppItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: (updatedApp: AppItem) => void;
}

const EditAppModalBase: React.FC<EditAppModalProps> = ({
  app,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { categories, updateApp } = useDatabase();

  // Primary Fields
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState<AppType>('app');

  // Media (Icon & Screenshots)
  const [iconUrl, setIconUrl] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [newScreenshotUrl, setNewScreenshotUrl] = useState('');
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [isUploadingScreenshot, setIsUploadingScreenshot] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Technical info
  const [version, setVersion] = useState('1.0.0');
  const [sizeMb, setSizeMb] = useState<number>(10.0);
  const [pwaUrl, setPwaUrl] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  // Monetization & Pricing
  const [monetizationModel, setMonetizationModel] = useState<
    'free_with_iap' | 'free_no_monetization' | 'free_with_subscription' | 'paid' | 'subscription'
  >('free_with_iap');
  const [pricingType, setPricingType] = useState<PricingType>('free');
  const [price, setPrice] = useState<number>(0);
  const [hasInAppPurchases, setHasInAppPurchases] = useState(true);
  const [inAppPurchasesDetails, setInAppPurchasesDetails] = useState('');
  const [hasSubscriptionOption, setHasSubscriptionOption] = useState(false);
  const [subscriptionDetails, setSubscriptionDetails] = useState('');

  // Status & Feedback
  const [status, setStatus] = useState<AppStatus>('draft');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // File input references
  const iconFileInputRef = useRef<HTMLInputElement>(null);
  const screenshotFileInputRef = useRef<HTMLInputElement>(null);

  const prevAppIdRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      prevIsOpenRef.current = false;
      return;
    }

    const isJustOpening = !prevIsOpenRef.current && isOpen;
    const isDifferentApp = !!app && app.id !== prevAppIdRef.current;

    if (app && (isJustOpening || isDifferentApp)) {
      prevAppIdRef.current = app.id;
      prevIsOpenRef.current = true;
      setTitle(app.title || '');
      setTagline(app.tagline || '');
      setDescription(app.description || '');
      setCategoryId(app.categoryId || 'cat-games');
      setType(app.type || 'app');

      // Media
      setIconUrl(app.iconUrl || '');
      setScreenshots(
        Array.isArray(app.screenshots)
          ? app.screenshots.filter((s: string) => typeof s === 'string' && s.trim().length > 0)
          : []
      );
      setNewScreenshotUrl('');

      // Tech info
      setVersion(app.version || '1.0.0');
      setSizeMb(typeof app.sizeMb === 'number' ? app.sizeMb : 12.0);
      setPwaUrl(app.appUrl || app.pwaUrl || '');
      setDownloadUrl(app.downloadUrl || '');
      setTagsInput(app.tags ? app.tags.join(', ') : '');

      // Monetization
      setPricingType(app.pricingType || 'free');
      setPrice(app.price || 0);
      setMonetizationModel(
        app.monetizationModel ||
          (app.pricingType === 'paid'
            ? 'paid'
            : app.pricingType === 'subscription'
            ? 'subscription'
            : app.hasSubscriptionOption
            ? 'free_with_subscription'
            : app.hasInAppPurchases
            ? 'free_with_iap'
            : 'free_no_monetization')
      );
      setHasInAppPurchases(app.hasInAppPurchases ?? false);
      setInAppPurchasesDetails(app.inAppPurchasesDetails || '');
      setHasSubscriptionOption(app.hasSubscriptionOption ?? false);
      setSubscriptionDetails(app.subscriptionDetails || '');

      setStatus(app.status || 'draft');
      setUploadError(null);
      setFormError(null);
      setSaveSuccess(false);
    }
  }, [app?.id, isOpen]);

  if (!app) return null;

  // Handler for uploading new Icon
  const handleIconFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingIcon(true);
    setUploadError(null);
    try {
      const dataUrl = await processUploadedImage(file, 'icon', {
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.9,
      });
      setIconUrl(dataUrl);
    } catch (err: any) {
      setUploadError(err.message || 'Erro ao processar imagem do ícone.');
    } finally {
      setIsUploadingIcon(false);
      if (iconFileInputRef.current) {
        iconFileInputRef.current.value = '';
      }
    }
  };

  // Handler for uploading new Screenshots (allows multiple selection)
  const handleScreenshotFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingScreenshot(true);
    setUploadError(null);
    try {
      const newUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const dataUrl = await processUploadedImage(file, 'screenshot', {
          maxWidth: 1600,
          maxHeight: 1200,
          quality: 0.85,
        });
        newUrls.push(dataUrl);
      }
      setScreenshots((prev) => [...prev, ...newUrls]);
    } catch (err: any) {
      setUploadError(err.message || 'Erro ao processar as capturas de tela.');
    } finally {
      setIsUploadingScreenshot(false);
      if (screenshotFileInputRef.current) {
        screenshotFileInputRef.current.value = '';
      }
    }
  };

  // Add screenshot by direct URL
  const handleAddScreenshotUrl = () => {
    const trimmed = newScreenshotUrl.trim();
    if (!trimmed) return;
    setScreenshots((prev) => [...prev, trimmed]);
    setNewScreenshotUrl('');
  };

  // Remove a screenshot by index
  const handleRemoveScreenshot = (indexToRemove: number) => {
    setScreenshots((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Move screenshot position (reorder)
  const handleMoveScreenshot = (index: number, direction: 'left' | 'right') => {
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= screenshots.length) return;
    setScreenshots((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  const handleSubmit = (targetStatus?: AppStatus) => {
    if (!title.trim()) {
      setFormError('Por favor, informe o nome do aplicativo.');
      return;
    }

    setFormError(null);
    const selectedCategory = categories.find((c) => c.id === categoryId);
    const categoryName = selectedCategory ? selectedCategory.name : app.categoryName;
    const finalStatus = targetStatus || status;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const updated = updateApp(app.id, {
      title: title.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      categoryId,
      categoryName,
      type,
      // Media
      iconUrl: iconUrl.trim() || app.iconUrl,
      screenshots: screenshots.length > 0 ? screenshots : app.screenshots,
      // Tech
      version: version.trim() || '1.0.0',
      sizeMb: Number(sizeMb) > 0 ? Number(sizeMb) : app.sizeMb,
      tags,
      pwaUrl: pwaUrl.trim() || app.pwaUrl,
      appUrl: pwaUrl.trim() || app.appUrl || app.pwaUrl,
      downloadUrl: downloadUrl.trim() || app.downloadUrl,
      // Monetization
      pricingType,
      price: pricingType === 'free' ? 0 : price,
      monetizationModel,
      hasInAppPurchases: monetizationModel === 'free_with_iap',
      inAppPurchasesDetails:
        monetizationModel === 'free_with_iap' ? inAppPurchasesDetails.trim() : undefined,
      hasSubscriptionOption: monetizationModel === 'free_with_subscription',
      subscriptionDetails:
        monetizationModel === 'free_with_subscription' ? subscriptionDetails.trim() : undefined,
      status: finalStatus,
      updatedDate: new Date().toISOString().split('T')[0],
    });

    if (updated) {
      setSaveSuccess(true);
      if (onUpdated) {
        onUpdated(updated);
      }
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1200);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="2xl" showCloseButton={true}>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Editar Aplicativo Completo
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Altere nome, categoria, descrições, ícone, capturas de tela, versão, tags e monetização.
            </p>
          </div>

          <Badge
            variant={
              status === 'draft'
                ? 'warning'
                : status === 'pending_review'
                ? 'purple'
                : 'success'
            }
            size="sm"
          >
            {status === 'draft'
              ? 'Rascunho'
              : status === 'pending_review'
              ? 'Em Revisão'
              : 'Publicado'}
          </Badge>
        </div>

        {/* Feedback messages */}
        {saveSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Todas as alterações foram salvas com sucesso no banco de dados!</span>
          </div>
        )}

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {uploadError && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Scrollable Form Body with all fields */}
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
          {/* ============================================================ */}
          {/* SEÇÃO 1: INFORMAÇÕES BÁSICAS (Nome, Tipo, Categoria)        */}
          {/* ============================================================ */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                1. Informações Básicas
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Nome do Aplicativo / Jogo *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: ReallityLife, Preço X, Mente Ágil..."
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tipo
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as AppType)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="app">Aplicativo</option>
                  <option value="game">Jogo</option>
                  <option value="tool">Ferramenta</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <FolderTree className="w-3.5 h-3.5 text-indigo-500" />
                  Categoria Principal *
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                >
                  {categories
                    .filter((c) => c.id !== 'cat-all')
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tagline / Descrição Curta *
                </label>
                <Input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Frase curta de impacto visível nos cards de listagem"
                />
              </div>
            </div>

            {/* Descrição Completa */}
            <div>
              <Textarea
                label="Descrição Completa do Aplicativo *"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detalhe o propósito do app, funcionalidades principais, recursos exclusivos e instruções para o usuário..."
                required
              />
            </div>
          </div>

          {/* ============================================================ */}
          {/* SEÇÃO 2: ÍCONE (Upload ou URL)                                */}
          {/* ============================================================ */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <ImageIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                2. Ícone do Aplicativo
              </h3>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {/* Preview Thumbnail */}
              <div className="relative shrink-0">
                <img
                  src={iconUrl.trim() || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80'}
                  alt="Prévia do Ícone"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-md bg-white dark:bg-slate-800"
                />
                {isUploadingIcon && (
                  <div className="absolute inset-0 bg-black/60 rounded-2xl flex items-center justify-center text-white">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  </div>
                )}
              </div>

              {/* Upload Controls & URL fallback */}
              <div className="flex-1 space-y-2 w-full">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="file"
                    ref={iconFileInputRef}
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleIconFileUpload}
                    className="hidden"
                    id="edit-icon-file-input"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => iconFileInputRef.current?.click()}
                    disabled={isUploadingIcon}
                    leftIcon={<Upload className="w-3.5 h-3.5" />}
                    className="text-xs"
                  >
                    {isUploadingIcon ? 'Processando Ícone...' : 'Fazer Upload de Novo Ícone'}
                  </Button>

                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    Formatos: PNG, JPG, WebP, SVG (até 512x512)
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                    Ou informe uma URL direta da imagem:
                  </label>
                  <Input
                    value={iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="https://.../icon.png ou data:image/..."
                    className="text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* SEÇÃO 3: CAPTURAS DE TELA (Screenshots - Upload / Adicionar / Excluir) */}
          {/* ============================================================ */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                  3. Screenshots / Capturas de Tela
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {screenshots.length} capturas cadastradas
              </span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Faça upload de fotos ou adicione links de prévias do app. É possível reordenar ou remover a qualquer momento.
            </p>

            {/* Upload Buttons & URL Input */}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="file"
                  ref={screenshotFileInputRef}
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleScreenshotFilesUpload}
                  className="hidden"
                  id="edit-screenshots-file-input"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => screenshotFileInputRef.current?.click()}
                  disabled={isUploadingScreenshot}
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  className="text-xs justify-center shrink-0"
                >
                  {isUploadingScreenshot ? 'Processando Capturas...' : 'Upload de Imagens do Computador'}
                </Button>

                <div className="flex items-center gap-2 flex-1">
                  <Input
                    value={newScreenshotUrl}
                    onChange={(e) => setNewScreenshotUrl(e.target.value)}
                    placeholder="Ou cole a URL de uma imagem (https://...)"
                    className="text-xs flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddScreenshotUrl}
                    disabled={!newScreenshotUrl.trim()}
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                    className="text-xs shrink-0"
                  >
                    Adicionar URL
                  </Button>
                </div>
              </div>

              {/* Screenshots Gallery Grid (with delete and reorder buttons) */}
              {screenshots.filter((s) => typeof s === 'string' && s.trim().length > 0).length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
                  {screenshots
                    .filter((s) => typeof s === 'string' && s.trim().length > 0)
                    .map((shot, idx) => (
                    <div
                      key={idx}
                      className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 aspect-[16/10] shadow-xs"
                    >
                      <img
                        src={shot.trim()}
                        alt={`Screenshot ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />

                      {/* Pill Badge */}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-semibold text-white">
                        #{idx + 1}
                      </span>

                      {/* Action Overlay */}
                      <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveScreenshot(idx, 'left')}
                            className="p-1 rounded bg-white/20 hover:bg-white/30 text-white text-[10px] transition cursor-pointer"
                            title="Mover para esquerda"
                          >
                            ←
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleRemoveScreenshot(idx)}
                          className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition cursor-pointer shadow-xs"
                          title="Excluir captura"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {idx < screenshots.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveScreenshot(idx, 'right')}
                            className="p-1 rounded bg-white/20 hover:bg-white/30 text-white text-[10px] transition cursor-pointer"
                            title="Mover para direita"
                          >
                            →
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-400 dark:text-slate-500">
                  Nenhuma captura de tela cadastrada. Faça upload de pelo menos 1 imagem para enriquecer a apresentação do app.
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* SEÇÃO 4: DADOS TÉCNICOS (Versão, Tamanho, Tags, URL PWA)    */}
          {/* ============================================================ */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <HardDrive className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                4. Dados Técnicos & Parâmetros
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <GitBranch className="w-3.5 h-3.5 text-indigo-500" />
                  Versão do App *
                </label>
                <Input
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Ex: 1.0.0 ou 2.1.4"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <HardDrive className="w-3.5 h-3.5 text-indigo-500" />
                  Tamanho Estimado (MB) *
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={sizeMb}
                  onChange={(e) => setSizeMb(parseFloat(e.target.value) || 0)}
                  placeholder="Ex: 12.5"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-500" />
                  URL Web / Acesso Online
                </label>
                <Input
                  value={pwaUrl}
                  onChange={(e) => setPwaUrl(e.target.value)}
                  placeholder="https://meuapp.com ou #play-quiz"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                Link de Download do Aplicativo / Jogo (Para as pessoas baixarem)
              </label>
              <Input
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://... (Link direto do APK, instalador, Google Drive, Mega, etc.)"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Link onde os usuários clicarão no botão "Baixar" para fazer o download do arquivo ou APK.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-indigo-500" />
                Tags de Busca (separadas por vírgula)
              </label>
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Ex: Freemium, RPG, Quiz, Imobiliária, Finanças, Offline, PWA"
              />
            </div>
          </div>

          {/* ============================================================ */}
          {/* SEÇÃO 5: MODELO DE MONETIZAÇÃO & PREÇOS                     */}
          {/* ============================================================ */}
          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-indigo-600" />
                5. Modelo de Monetização & Preços
              </span>
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold bg-amber-100/80 dark:bg-amber-950/80 px-2 py-0.5 rounded-full">
                {status === 'published' ? 'Preços Ativos' : 'Rascunho Provisório'}
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Selecione o Modelo de Negócio
              </label>
              <select
                value={monetizationModel}
                onChange={(e) => {
                  const val = e.target.value as any;
                  setMonetizationModel(val);
                  if (val === 'free_with_iap') {
                    setPricingType('free');
                    setPrice(0);
                    setHasInAppPurchases(true);
                    setHasSubscriptionOption(false);
                  } else if (val === 'free_no_monetization') {
                    setPricingType('free');
                    setPrice(0);
                    setHasInAppPurchases(false);
                    setHasSubscriptionOption(false);
                  } else if (val === 'free_with_subscription') {
                    setPricingType('free');
                    setPrice(0);
                    setHasInAppPurchases(false);
                    setHasSubscriptionOption(true);
                  } else if (val === 'paid') {
                    setPricingType('paid');
                    setHasInAppPurchases(false);
                    setHasSubscriptionOption(false);
                  } else if (val === 'subscription') {
                    setPricingType('subscription');
                    setHasInAppPurchases(false);
                    setHasSubscriptionOption(true);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="free_with_iap">Gratuito + Compras Internas (Freemium com itens opcionais)</option>
                <option value="free_no_monetization">Gratuito sem monetização (100% Grátis)</option>
                <option value="free_with_subscription">Gratuito com opção de Assinatura para Anunciantes</option>
                <option value="paid">Pago (Preço de compra único)</option>
                <option value="subscription">Assinatura Mensal de Usuário</option>
              </select>
            </div>

            {/* Compras Internas (IAP) fields */}
            {monetizationModel === 'free_with_iap' && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Detalhes das Compras no Aplicativo (IAP)
                  </span>
                  <span className="text-[10px] text-slate-500 italic">
                    Valores em rascunho
                  </span>
                </div>
                <Input
                  value={inAppPurchasesDetails}
                  onChange={(e) => setInAppPurchasesDetails(e.target.value)}
                  placeholder="Ex: Pacotes de moedas, cosméticos e vidas extras a partir de R$ 4,90"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  O aplicativo é baixado gratuitamente. Usuários poderão comprar itens opcionais e desbloquear recursos internamente.
                </p>
              </div>
            )}

            {/* Sem monetização info */}
            {monetizationModel === 'free_no_monetization' && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-800 dark:text-emerald-300">
                <p className="font-semibold">Aplicativo 100% Gratuito</p>
                <p className="text-[11px] mt-0.5 text-emerald-700 dark:text-emerald-400">
                  Nenhuma cobrança será efetuada aos usuários. Sem compras no app, anúncios intrusivos ou mensalidades.
                </p>
              </div>
            )}

            {/* Opção de assinatura para anunciantes */}
            {monetizationModel === 'free_with_subscription' && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Detalhes da Assinatura para Anunciantes / Profissionais
                  </span>
                  <span className="text-[10px] text-slate-500 italic">
                    Planos em rascunho
                  </span>
                </div>
                <Input
                  value={subscriptionDetails}
                  onChange={(e) => setSubscriptionDetails(e.target.value)}
                  placeholder="Ex: Planos Pro para corretores e imobiliárias com destaque a R$ 49,90/mês"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  A navegação é 100% gratuita para o público geral. Anunciantes e empresas pagam planos de assinatura para destaque.
                </p>
              </div>
            )}

            {/* Preço de compra se for app pago */}
            {(monetizationModel === 'paid' || monetizationModel === 'subscription') && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {monetizationModel === 'subscription' ? 'Mensalidade em Reais (R$/mês) *' : 'Preço de Compra Único (R$) *'}
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                  placeholder="Ex: 9.90"
                />
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* SEÇÃO 6: STATUS DE PUBLICAÇÃO                               */}
          {/* ============================================================ */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              6. Status do Aplicativo no Catálogo
            </label>
            <div className="flex items-center gap-2">
              {[
                { id: 'draft', label: 'Rascunho (Provisório)', color: 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20' },
                { id: 'pending_review', label: 'Em Revisão / Aprovação', color: 'border-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/20' },
                { id: 'published', label: 'Publicado Oficialmente', color: 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatus(s.id as AppStatus)}
                  className={`flex-1 p-2 rounded-xl text-xs font-medium border text-center transition cursor-pointer ${
                    status === s.id
                      ? `${s.color} border-2 font-bold text-slate-900 dark:text-white shadow-xs`
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleSubmit('draft')}
              leftIcon={<Save className="w-3.5 h-3.5" />}
            >
              Salvar como Rascunho
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => handleSubmit('published')}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Salvar & Publicar
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export const EditAppModal = React.memo(EditAppModalBase);
