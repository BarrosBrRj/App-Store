import React, { useState } from 'react';
import { X, Plus, Edit2, Trash2, FolderTree, Check, AlertCircle } from 'lucide-react';
import { Category } from '../../types';
import { useDatabase } from '../../context/DatabaseContext';
import { Button } from '../../design-system/Button';

interface CategoryManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CategoryManagementModal: React.FC<CategoryManagementModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { categories, addCategory, updateCategory, deleteCategory } = useDatabase();
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [icon, setIcon] = useState('Sparkles');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const startEdit = (cat: Category) => {
    setEditingCatId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setIcon(cat.icon);
    setDescription(cat.description);
    setIsCreating(false);
    setErrorMsg('');
  };

  const startCreate = () => {
    setIsCreating(true);
    setEditingCatId(null);
    setName('');
    setSlug('');
    setIcon('Layers');
    setDescription('');
    setErrorMsg('');
  };

  const handleSave = () => {
    if (!name.trim()) {
      setErrorMsg('O nome da categoria é obrigatório.');
      return;
    }

    const calculatedSlug = slug.trim() || name.toLowerCase().replace(/\s+/g, '-');

    if (isCreating) {
      addCategory({
        name: name.trim(),
        slug: calculatedSlug,
        icon,
        description: description.trim(),
        featured: true,
        order: categories.length + 1,
      });
      setIsCreating(false);
    } else if (editingCatId) {
      updateCategory(editingCatId, {
        name: name.trim(),
        slug: calculatedSlug,
        icon,
        description: description.trim(),
      });
      setEditingCatId(null);
    }

    setName('');
    setSlug('');
    setDescription('');
    setErrorMsg('');
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja remover esta categoria?')) {
      deleteCategory(id);
      if (editingCatId === id) setEditingCatId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <FolderTree className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Gerenciar Categorias (Admin)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Taxonomia da loja editável para organizadores e administradores
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form for Creating or Editing */}
          {(isCreating || editingCatId) && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/70 border border-slate-200 dark:border-slate-700/80 space-y-3 animate-in fade-in">
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                {isCreating ? 'Nova Categoria' : 'Editar Categoria'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Nome
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Educação, Finanças"
                    className="w-full text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Ícone (Lucide)
                  </label>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Sparkles">Sparkles (Destaque)</option>
                    <option value="Gamepad2">Gamepad2 (Jogos)</option>
                    <option value="GraduationCap">GraduationCap (Educação)</option>
                    <option value="CheckCircle2">CheckCircle2 (Produtividade)</option>
                    <option value="TrendingUp">TrendingUp (Finanças)</option>
                    <option value="Wrench">Wrench (Ferramentas)</option>
                    <option value="Cpu">Cpu (IA)</option>
                    <option value="Palette">Palette (Criatividade)</option>
                    <option value="Layers">Layers (Geral)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Descrição
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Resumo do tipo de apps que pertencem a esta categoria"
                  className="w-full text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingCatId(null);
                  }}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSave}
                  leftIcon={<Check className="w-3.5 h-3.5" />}
                  className="text-xs font-bold"
                >
                  Salvar Categoria
                </Button>
              </div>
            </div>
          )}

          {/* List of Existing Categories */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Categorias Ativas ({categories.length})
              </span>

              {!isCreating && !editingCatId && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={startCreate}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  className="text-xs py-1"
                >
                  Nova Categoria
                </Button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-850/60 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                        {cat.appCount} apps
                      </span>
                      {cat.id === 'cat-all' && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold">
                          Sistema
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {cat.description || `Ícone: ${cat.icon}`}
                    </p>
                  </div>

                  {cat.id !== 'cat-all' && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(cat)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Editar Categoria"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Excluir Categoria"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer info note */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
          <span>Alterações refletem instantaneamente no catálogo e nos filtros da loja.</span>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
            Fechar
          </Button>
        </div>
      </div>
    </div>
  );
};
