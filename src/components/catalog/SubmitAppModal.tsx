import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  UploadCloud,
  AlertCircle,
  CheckCircle,
  Gamepad2,
  LayoutGrid,
  Info,
  X,
  Plus,
  Trash2,
  RotateCcw,
  Image as ImageIcon,
  ImagePlus,
  Upload,
  RefreshCw,
  Link as LinkIcon,
  Loader2,
  Sparkles,
  Download,
  Globe,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../design-system/Modal';
import { Button } from '../../design-system/Button';
import { Input } from '../../design-system/Input';
import { Textarea } from '../../design-system/Textarea';
import { AppType } from '../../types';
import { processAppIconFile, processScreenshotFile } from '../../utils/imageUtils';

interface SubmitAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

const DRAFT_STORAGE_KEY = 'appstore_submit_app_draft_v2';

interface SubmitDraftState {
  title: string;
  tagline: string;
  description: string;
  downloadUrl: string;
  appUrl: string;
  categoryId: string;
  type: AppType;
  iconUrl: string;
  screenshots: string[];
  tagsInput: string;
  version: string;
  sizeMb: number;
}

const SubmitAppModalBase: React.FC<SubmitAppModalProps> = ({
  isOpen,
  onClose,
  onSubmitted,
}) => {
  const { categories, submitAppForReview, apps } = useDatabase();
  const { currentUser } = useAuth();

  // Apps submitted/created by this user
  const userSubmittedApps = React.useMemo(() => {
    if (!currentUser) return [];
    return apps.filter(
      (a) =>
        a.submitterUserId === currentUser.id ||
        (currentUser.email && a.submitterEmail === currentUser.email) ||
        a.developerId === currentUser.id
    );
  }, [apps, currentUser]);

  const [draftInitialized, setDraftInitialized] = useState(false);
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [categoryId, setCategoryId] = useState(categories.find((c) => c.id !== 'cat-all')?.id || 'cat-games');
  const [trailerUrl, setTrailerUrl] = useState('');
  const [musicNote, setMusicNote] = useState('');
  const [pricingType, setPricingType] = useState<'free' | 'paid' | 'subscription'>('free');
  const [price, setPrice] = useState(0);
  const [type, setType] = useState<AppType>('app');

  // Icon state & refs
  const [iconUrl, setIconUrl] = useState('');
  const [isIconUrlMode, setIsIconUrlMode] = useState(false);
  const [isProcessingIcon, setIsProcessingIcon] = useState(false);
  const iconFileInputRef = useRef<HTMLInputElement>(null);

  // Screenshots state & refs
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [isScreenshotUrlInputOpen, setIsScreenshotUrlInputOpen] = useState(false);
  const [tempScreenshotUrl, setTempScreenshotUrl] = useState('');
  const [isProcessingScreenshots, setIsProcessingScreenshots] = useState(false);
  const screenshotsFileInputRef = useRef<HTMLInputElement>(null);
  const replaceScreenshotInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIndexRef = useRef<number | null>(null);

  const [tagsInput, setTagsInput] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [sizeMb, setSizeMb] = useState(4.2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Restore saved draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed: Partial<SubmitDraftState> = JSON.parse(saved);
        if (typeof parsed.title === 'string') setTitle(parsed.title);
        if (typeof parsed.tagline === 'string') setTagline(parsed.tagline);
        if (typeof parsed.description === 'string') setDescription(parsed.description);
        if (typeof parsed.downloadUrl === 'string') setDownloadUrl(parsed.downloadUrl);
        if (typeof parsed.appUrl === 'string') setAppUrl(parsed.appUrl);
        if (typeof parsed.categoryId === 'string' && parsed.categoryId) setCategoryId(parsed.categoryId);
        if (parsed.type === 'app' || parsed.type === 'game') setType(parsed.type);
        if (typeof parsed.iconUrl === 'string') {
          setIconUrl(parsed.iconUrl);
          if (parsed.iconUrl.startsWith('http://') || parsed.iconUrl.startsWith('https://')) {
            setIsIconUrlMode(true);
          }
        }
        if (Array.isArray(parsed.screenshots)) {
          const valid = parsed.screenshots
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => s.trim());
          setScreenshots(valid);
        }
        if (typeof parsed.tagsInput === 'string') setTagsInput(parsed.tagsInput);
        if (typeof parsed.version === 'string') setVersion(parsed.version);
        if (typeof parsed.sizeMb === 'number') setSizeMb(parsed.sizeMb);
      }
    } catch (e) {
      console.error('Error restoring submit draft', e);
    } finally {
      setDraftInitialized(true);
    }
  }, []);

  // Auto-save form draft so switching tabs or leaving and returning preserves all filled fields
  useEffect(() => {
    if (!draftInitialized) return;
    const draft: SubmitDraftState = {
      title,
      tagline,
      description,
      downloadUrl,
      appUrl,
      categoryId,
      type,
      iconUrl,
      screenshots,
      tagsInput,
      version,
      sizeMb,
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch (e) {
      // Storage quota or serialization warning - silently handle
      console.warn('Unable to persist draft to localStorage', e);
    }
  }, [
    draftInitialized,
    title,
    tagline,
    description,
    downloadUrl,
    appUrl,
    categoryId,
    type,
    iconUrl,
    screenshots,
    tagsInput,
    version,
    sizeMb,
  ]);

  // Clean form state helper
  const resetForm = useCallback(() => {
    setTitle('');
    setTagline('');
    setDescription('');
    setDownloadUrl('');
    setAppUrl('');
    setCategoryId(categories[0]?.id || 'cat-prod');
    setType('app');
    setIconUrl('');
    setIsIconUrlMode(false);
    setScreenshots([]);
    setTempScreenshotUrl('');
    setIsScreenshotUrlInputOpen(false);
    setTagsInput('');
    setVersion('1.0.0');
    setSizeMb(4.2);
    setError(null);
  }, [categories]);

  // Manual close: user explicitly clicks Cancelar or closes the modal manually (via X button)
  const handleManualClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Clear draft button
  const handleClearDraft = useCallback(() => {
    if (window.confirm('Deseja limpar todos os campos e imagens selecionadas do formulário?')) {
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {}
      resetForm();
    }
  }, [resetForm]);

  // ----------------------------------------------------
  // ICON UPLOAD & MANAGEMENT HANDLERS
  // ----------------------------------------------------
  const handleIconFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingIcon(true);
    setError(null);
    try {
      const processed = await processAppIconFile(file);
      setIconUrl(processed);
      setIsIconUrlMode(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao processar arquivo de imagem.';
      setError(`Erro no ícone: ${msg}`);
    } finally {
      setIsProcessingIcon(false);
      // Reset input value so same file can be picked again if desired
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveIcon = () => {
    setIconUrl('');
    if (iconFileInputRef.current) iconFileInputRef.current.value = '';
  };

  // ----------------------------------------------------
  // SCREENSHOTS UPLOAD & MANAGEMENT HANDLERS
  // ----------------------------------------------------
  const handleScreenshotsFilesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    setIsProcessingScreenshots(true);
    setError(null);

    try {
      const processedImages: string[] = [];
      for (const file of files) {
        if (file.type.startsWith('image/')) {
          const dataUrl = await processScreenshotFile(file);
          processedImages.push(dataUrl);
        }
      }

      if (processedImages.length > 0) {
        setScreenshots((prev) => [...prev, ...processedImages]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao processar imagens da galeria.';
      setError(`Erro nas capturas de tela: ${msg}`);
    } finally {
      setIsProcessingScreenshots(false);
      if (e.target) e.target.value = '';
    }
  };

  // Replace a specific screenshot with another file
  const handleTriggerReplaceScreenshot = (index: number) => {
    replaceTargetIndexRef.current = index;
    replaceScreenshotInputRef.current?.click();
  };

  const handleReplaceScreenshotFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = replaceTargetIndexRef.current;
    if (!file || targetIdx === null) return;

    setIsProcessingScreenshots(true);
    setError(null);

    try {
      const processed = await processScreenshotFile(file);
      setScreenshots((prev) => {
        const copy = [...prev];
        if (targetIdx >= 0 && targetIdx < copy.length) {
          copy[targetIdx] = processed;
        }
        return copy;
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao substituir imagem.';
      setError(msg);
    } finally {
      setIsProcessingScreenshots(false);
      replaceTargetIndexRef.current = null;
      if (e.target) e.target.value = '';
    }
  };

  // Remove single screenshot
  const handleRemoveScreenshot = (index: number) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== index));
  };

  // Add screenshot via external URL alternative
  const handleAddScreenshotUrl = () => {
    const trimmed = tempScreenshotUrl.trim();
    if (!trimmed) return;
    setScreenshots((prev) => [...prev, trimmed]);
    setTempScreenshotUrl('');
  };

  // ----------------------------------------------------
  // SUBMISSION HANDLER
  // ----------------------------------------------------
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Informe o título do aplicativo ou jogo.');
      return;
    }
    if (!tagline.trim()) {
      setError('Informe um subtítulo ou slogan curto.');
      return;
    }
    if (!description.trim()) {
      setError('Informe uma descrição detalhada.');
      return;
    }

    if (!downloadUrl.trim() && !appUrl.trim()) {
      setError(
        type === 'game'
          ? 'Informe o Link de Download do jogo (ou o link para jogar online).'
          : 'Informe o Link de Download do aplicativo (ou o link de acesso web).'
      );
      return;
    }

    let normalizedDownloadUrl = downloadUrl.trim();
    if (normalizedDownloadUrl && !/^https?:\/\//i.test(normalizedDownloadUrl) && !normalizedDownloadUrl.startsWith('#')) {
      normalizedDownloadUrl = `https://${normalizedDownloadUrl}`;
    }

    let normalizedAppUrl = appUrl.trim();
    if (normalizedAppUrl && !/^https?:\/\//i.test(normalizedAppUrl) && !normalizedAppUrl.startsWith('#')) {
      normalizedAppUrl = `https://${normalizedAppUrl}`;
    }

    if (!normalizedAppUrl && normalizedDownloadUrl) {
      normalizedAppUrl = normalizedDownloadUrl;
    }
    if (!normalizedDownloadUrl && normalizedAppUrl) {
      normalizedDownloadUrl = normalizedAppUrl;
    }

    try {
      if (normalizedDownloadUrl && !normalizedDownloadUrl.startsWith('#')) {
        new URL(normalizedDownloadUrl);
      }
      if (normalizedAppUrl && !normalizedAppUrl.startsWith('#')) {
        new URL(normalizedAppUrl);
      }
    } catch {
      setError('Informe uma URL de download ou acesso válida (ex: https://meuapp.com/download ou link do Drive/Mega).');
      return;
    }

    const selectedCategory = categories.find((c) => c.id === categoryId) || categories[0];
    const resolvedIconUrl =
      iconUrl.trim() ||
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80';

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    // Collect all valid screenshots including quick-add if non-empty
    const validScreenshots = screenshots
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (tempScreenshotUrl.trim() && !validScreenshots.includes(tempScreenshotUrl.trim())) {
      validScreenshots.push(tempScreenshotUrl.trim());
    }

    setIsSubmitting(true);

    try {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      // Banner URL defaults to first screenshot or icon
      const bannerUrl =
        validScreenshots[0] ||
        resolvedIconUrl ||
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80';

      submitAppForReview({
        title: title.trim(),
        slug: generatedSlug || `app-${Date.now()}`,
        tagline: tagline.trim(),
        description: description.trim(),
        categoryId: selectedCategory?.id || 'cat-prod',
        categoryName: selectedCategory?.name || 'Geral',
        developerId: currentUser?.id || 'dev-community',
        developerName: currentUser?.name || 'Desenvolvedor da Comunidade',
        developerVerified: false,
        type,
        pricingType,
        price: pricingType === 'free' ? 0 : Math.max(0, price),
        currency: 'BRL',
        iconUrl: resolvedIconUrl,
        bannerUrl,
        pwaUrl: normalizedAppUrl,
        appUrl: normalizedAppUrl,
        downloadUrl: normalizedDownloadUrl,
        screenshots:
          validScreenshots.length > 0
            ? validScreenshots
            : ['https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'],
        tags: tags.length > 0 ? tags : [type, 'gratuito', 'comunidade'],
        version: version.trim() || '1.0.0',
        sizeMb: sizeMb || 4.2,
        featured: false,
        trailerUrl: trailerUrl.trim() || undefined,
        musicNote: musicNote.trim() || undefined,
      });

      // Clear draft on successful submission
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {}

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setIsSubmitting(false);
        resetForm();
        onClose();
        if (onSubmitted) onSubmitted();
      }, 1600);
    } catch (err: unknown) {
      setIsSubmitting(false);
      const e = err as Error;
      setError(e.message || 'Erro ao enviar aplicativo para análise.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleManualClose}
      title="Enviar Aplicativo ou Jogo para Análise"
      subtitle="Qualquer usuário pode submeter um app ou jogo gratuito. Ele passará pela curadoria do Administrador."
      maxWidth="lg"
      closeOnBackdropClick={false}
    >
      {/* Hidden File Inputs for Device Gallery Selection */}
      <input
        type="file"
        ref={iconFileInputRef}
        accept="image/*"
        className="hidden"
        onChange={handleIconFileSelect}
      />
      <input
        type="file"
        ref={screenshotsFileInputRef}
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleScreenshotsFilesSelect}
      />
      <input
        type="file"
        ref={replaceScreenshotInputRef}
        accept="image/*"
        className="hidden"
        onChange={handleReplaceScreenshotFileChange}
      />

      {success ? (
        <div className="p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Enviado com Sucesso!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Seu aplicativo entrou na fila com status <strong>"Em análise"</strong>. Ele ficará visível no painel do administrador para avaliação e, uma vez aprovado, aparecerá com todas as imagens no catálogo da loja.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          {/* Model Banner: Free Unlimited Publishing with Sales Commission */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-indigo-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  Publicação 100% Gratuita e Ilimitada
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  Cadastre quantos aplicativos e jogos desejar sem taxas de adesão. A loja recebe apenas uma comissão sobre as vendas e compras no aplicativo.
                </span>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end shrink-0 pl-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-300/60 dark:border-emerald-700/60">
                Envio Livre
              </span>
              {userSubmittedApps.length > 0 && (
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  {userSubmittedApps.length} {userSubmittedApps.length === 1 ? 'app enviado' : 'apps enviados'}
                </span>
              )}
            </div>
          </div>

          {/* Informational callout */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs text-indigo-900 dark:text-indigo-200">
            <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold block">Envio de Imagens da Galeria:</span>
              <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                Você pode fazer upload direto de fotos da galeria do seu dispositivo móvel ou computador para o ícone e capturas de tela. As imagens são otimizadas automaticamente e ficam salvas com alta nitidez.
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Type Selector (App vs Jogo) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tipo de Conteúdo
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('app')}
                className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  type === 'app'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Aplicativo (PWA)</span>
              </button>
              <button
                type="button"
                onClick={() => setType('game')}
                className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-semibold transition cursor-pointer ${
                  type === 'game'
                    ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Jogo Web / PWA</span>
              </button>
            </div>
          </div>

          {/* Title & Tagline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Input
                label="Título do Aplicativo ou Jogo *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Tarefas Pro, Galaxy Runner..."
                required
              />
            </div>
            <div>
              <Input
                label="Subtítulo / Slogan Curto *"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ex: Organize seu dia com foco total"
                required
              />
            </div>
          </div>

          {/* Category & Version */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Categoria Principal
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                {categories.filter((c) => c.id !== 'cat-all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Input
                label="Versão"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
              />
            </div>
          </div>

          {/* Preço / modelo de cobrança */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Modelo de cobrança
              </label>
              <select
                value={pricingType}
                onChange={(e) => setPricingType(e.target.value as 'free' | 'paid' | 'subscription')}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="free">Grátis</option>
                <option value="paid">Pago (preço único)</option>
                <option value="subscription">Assinatura mensal</option>
              </select>
              <p className="text-[11px] text-slate-500 mt-1">Você fica com 80% de cada venda; a plataforma retém 20%.</p>
            </div>
            {pricingType !== 'free' && (
              <div>
                <Input
                  label={pricingType === 'subscription' ? 'Preço mensal (R$)' : 'Preço (R$)'}
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                  placeholder="Ex: 9.90"
                />
              </div>
            )}
          </div>

          {/* Vídeo e música: chamam muita atenção na ficha */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Vídeo de prévia / trailer (YouTube ou MP4)"
              value={trailerUrl} onChange={(e) => setTrailerUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..." />
            <Input label="Música / trilha do jogo (se tiver)"
              value={musicNote} onChange={(e) => setMusicNote(e.target.value)}
              placeholder="Ex: Jukebox com 5 faixas dentro do jogo" />
          </div>

          {/* Description */}
          <div>
            <Textarea
              label="Descrição Completa *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Descreva funcionalidades, benefícios e o que torna seu app único..."
              required
            />
          </div>

          {/* ========================================================================= */}
          {/* LINKS DE DOWNLOAD E ACESSO DO APLICATIVO OU JOGO */}
          {/* ========================================================================= */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-slate-50 to-emerald-50/50 dark:from-indigo-950/40 dark:via-slate-900/60 dark:to-emerald-950/30 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-600/10 dark:bg-indigo-400/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <Download className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                  Link de Download & Acesso do {type === 'game' ? 'Jogo' : 'Aplicativo'}
                </h4>
              </div>
              <span className="text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200/80 dark:border-indigo-800">
                Obrigatório ao menos 1
              </span>
            </div>

            {/* Link Direto de Download (APK / Instalador / Arquivo) */}
            <div className="space-y-1">
              <Input
                label={`Link de Download do ${type === 'game' ? 'Jogo' : 'App'} (Para as pessoas baixarem) *`}
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://... (Link direto do APK, Google Drive, Mega, Mediafire, etc.)"
                leftIcon={<Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Link onde as pessoas vão clicar no botão <strong>"Baixar"</strong> para fazer o download do arquivo, APK ou instalador no celular ou computador.
              </p>
            </div>

            {/* Link de Acesso Web / Jogo Online (PWA / Navegador) */}
            <div className="space-y-1">
              <Input
                label={`Link de Acesso Web / ${type === 'game' ? 'Jogar' : 'Acessar'} Online (Opcional)`}
                value={appUrl}
                onChange={(e) => setAppUrl(e.target.value)}
                placeholder="https://meuapp.com ou https://meujogo.com"
                leftIcon={<Globe className="w-4 h-4 text-indigo-500" />}
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se tiver versão para rodar diretamente pelo navegador web (PWA/HTML5/WebGL), informe aqui para as pessoas poderem abrir ou jogar sem precisar baixar.
              </p>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* ÍCONE DO APP: UPLOAD DA GALERIA + PRÉVIA + TROCAR/REMOVER + SUPORTE A URL */}
          {/* ========================================================================= */}
          <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Ícone do Aplicativo *</span>
              </label>
              <button
                type="button"
                onClick={() => setIsIconUrlMode((prev) => !prev)}
                className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                {isIconUrlMode ? (
                  <>
                    <Upload className="w-3 h-3" />
                    <span>Upload da Galeria</span>
                  </>
                ) : (
                  <>
                    <LinkIcon className="w-3 h-3" />
                    <span>Colar Link / URL</span>
                  </>
                )}
              </button>
            </div>

            {/* If Icon is Selected (Preview state) */}
            {iconUrl.trim() ? (
              <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative group shrink-0 w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shadow-xs">
                    <img
                      src={iconUrl.trim()}
                      alt="Prévia do Ícone"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Ícone selecionado
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                        {iconUrl.startsWith('data:') ? 'Galeria' : 'Link Web'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                      {iconUrl.startsWith('data:') ? 'Imagem salva e otimizada' : iconUrl}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (isIconUrlMode) {
                        const newUrl = window.prompt('Cole a nova URL do ícone:', iconUrl);
                        if (newUrl !== null && newUrl.trim()) setIconUrl(newUrl.trim());
                      } else {
                        iconFileInputRef.current?.click();
                      }
                    }}
                    leftIcon={<RefreshCw className="w-3 h-3" />}
                    className="text-xs h-8 px-2.5"
                  >
                    Trocar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveIcon}
                    leftIcon={<Trash2 className="w-3 h-3" />}
                    className="text-xs h-8 px-2.5 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    Remover
                  </Button>
                </div>
              </div>
            ) : isIconUrlMode ? (
              /* URL Mode Input */
              <div className="space-y-1.5">
                <Input
                  placeholder="https://exemplo.com/icone.png"
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Insira o link direto de uma imagem quadrada (PNG ou JPG).
                </p>
              </div>
            ) : (
              /* Gallery Upload Dropzone */
              <div
                onClick={() => iconFileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 transition bg-white/70 dark:bg-slate-900/60 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    {isProcessingIcon ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Upload className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {isProcessingIcon ? 'Processando imagem...' : 'Escolher imagem da galeria do dispositivo'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                      Aceita fotos e arquivos PNG, JPG ou WebP (proporção quadrada 1:1 recomendada)
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs pointer-events-none shrink-0"
                >
                  Selecionar Foto
                </Button>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* CAPTURAS DE TELA: UPLOAD DA GALERIA + THUMBNAILS + TROCAR/REMOVER + URL */}
          {/* ========================================================================= */}
          <div className="space-y-3 p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Capturas de Tela da Galeria</span>
                  <span className="text-[11px] font-normal text-slate-500">
                    ({screenshots.length} {screenshots.length === 1 ? 'imagem' : 'imagens'})
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  A 1ª imagem da lista será usada automaticamente como imagem de capa (banner) do app.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => screenshotsFileInputRef.current?.click()}
                  leftIcon={
                    isProcessingScreenshots ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )
                  }
                  className="text-xs shrink-0"
                >
                  + Fotos da Galeria
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsScreenshotUrlInputOpen((prev) => !prev)}
                  leftIcon={<LinkIcon className="w-3.5 h-3.5" />}
                  className="text-xs shrink-0"
                >
                  {isScreenshotUrlInputOpen ? 'Fechar URL' : 'Colar URL'}
                </Button>
              </div>
            </div>

            {/* Inline URL Add Box (Alternative) */}
            {isScreenshotUrlInputOpen && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/60 space-y-2 animate-in fade-in duration-150">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Adicionar captura via link externo:
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tempScreenshotUrl}
                    onChange={(e) => setTempScreenshotUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddScreenshotUrl();
                      }
                    }}
                    placeholder="https://exemplo.com/screenshot.jpg"
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddScreenshotUrl}
                    leftIcon={<Plus className="w-3 h-3" />}
                    className="text-xs shrink-0"
                  >
                    Adicionar
                  </Button>
                </div>
              </div>
            )}

            {/* List / Grid of Thumbnails with Change and Delete Options */}
            {screenshots.filter((s) => typeof s === 'string' && s.trim().length > 0).length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {screenshots
                  .filter((s) => typeof s === 'string' && s.trim().length > 0)
                  .map((url, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 shadow-xs flex flex-col"
                  >
                    {/* Badge Cover / Index */}
                    <div className="absolute top-1.5 left-1.5 z-10">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shadow-xs ${
                          idx === 0
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-900/80 text-slate-200 backdrop-blur-xs'
                        }`}
                      >
                        {idx === 0 ? 'Capa #1' : `#${idx + 1}`}
                      </span>
                    </div>

                    {/* Thumbnail Image */}
                    <div className="relative w-full h-32 sm:h-36 bg-slate-950 overflow-hidden flex items-center justify-center">
                      <img
                        src={url.trim()}
                        alt={`Captura ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>

                    {/* Card Actions: Trocar & Remover */}
                    <div className="flex items-center justify-between p-1.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => handleTriggerReplaceScreenshot(idx)}
                        className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                        title="Substituir esta imagem"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Trocar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveScreenshot(idx)}
                        className="text-[11px] font-medium text-rose-500 hover:text-rose-600 flex items-center gap-1 px-1.5 py-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                        title="Remover esta captura"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Excluir</span>
                      </button>
                    </div>
                  </div>
                ))}

                {/* Quick Add More Tile */}
                <button
                  type="button"
                  onClick={() => screenshotsFileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white/50 dark:bg-slate-900/40 hover:bg-indigo-50/30 transition h-32 sm:h-auto cursor-pointer"
                >
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-[11px] font-bold">+ Mais Fotos</span>
                </button>
              </div>
            ) : (
              /* Empty State Dropzone */
              <div
                onClick={() => screenshotsFileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-xl p-6 text-center transition bg-white/60 dark:bg-slate-900/40 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/20 space-y-2"
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                  {isProcessingScreenshots ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <ImagePlus className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Toque para selecionar capturas da galeria do dispositivo
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-0.5">
                    Você pode selecionar uma ou várias imagens de uma vez. Mostre telas reais do seu aplicativo ou jogo.
                  </p>
                </div>
                <div className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs pointer-events-none"
                    leftIcon={<Upload className="w-3 h-3" />}
                  >
                    Abrir Galeria
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          <div>
            <Input
              label="Tags / Palavras-chave (separadas por vírgula)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="ex: foco, tarefas, offline, produtividade"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleManualClose}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearDraft}
                className="text-xs text-slate-500 hover:text-rose-500"
                leftIcon={<RotateCcw className="w-3 h-3" />}
              >
                Limpar Rascunho
              </Button>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting || isProcessingIcon || isProcessingScreenshots}
              leftIcon={<UploadCloud className="w-4 h-4" />}
            >
              {isSubmitting ? 'Enviando...' : 'Enviar para Avaliação'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export const SubmitAppModal = React.memo(SubmitAppModalBase);
