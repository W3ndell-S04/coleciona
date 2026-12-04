import React, { useState, useEffect, useRef } from 'react';
import { Modal } from './Modal';
import { useAuth } from '../../context/AuthContext';
import { uploadPhotoToSupabase } from '../../lib/supabase';
import { isSafeHttpUrl, sanitizeHttpUrl } from '../../utils/urlValidator';
import { User, Camera, Upload, Loader2, Check, Sparkles, AlertCircle } from 'lucide-react';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, isDemo, updateProfile } = useAuth();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setAvatarUrl(user.avatar_url || '');
      setSuccessMsg(false);
      setErrorMsg(null);
    }
  }, [isOpen, user]);

  if (!user) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    if (isDemo || user.is_demo) {
      setErrorMsg('Upload de foto de perfil está disponível apenas para contas autenticadas.');
      e.target.value = '';
      return;
    }

    try {
      setIsUploading(true);
      const publicUrl = await uploadPhotoToSupabase(file, 'perfil', user.id);
      setAvatarUrl(publicUrl);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao enviar foto do perfil.';
      setErrorMsg(message);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim()) return;

    if (isDemo || user.is_demo) {
      setErrorMsg('Visitantes no Modo Demo não podem alterar ou persistir dados de perfil.');
      return;
    }

    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar && !isSafeHttpUrl(trimmedAvatar)) {
      setErrorMsg('A URL da foto de perfil deve utilizar protocolo http:// ou https:// válido.');
      return;
    }

    const safeAvatarUrl = sanitizeHttpUrl(trimmedAvatar);

    setIsSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        username: username.trim(),
        avatar_url: safeAvatarUrl,
      });
      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        onClose();
      }, 700);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar perfil.';
      setErrorMsg(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar Perfil de Usuário" subtitle="Altere seu nome, nome de usuário e foto de exibição no Coleciona">
      <form onSubmit={handleSave} className="space-y-5">
        {isDemo && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            Modo Visitante ativo: entre com uma conta autenticada para editar e salvar seu perfil.
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Avatar Upload Section */}
        <div className="flex flex-col items-center justify-center space-y-3 pb-2">
          <div className="relative group">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-indigo-500/30 dark:border-indigo-400/30 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shadow-lg">
              {sanitizeHttpUrl(avatarUrl) ? (
                <img
                  src={sanitizeHttpUrl(avatarUrl)}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-zinc-400" />
              )}

              {isUploading && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center text-white">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isDemo}
              className="absolute -bottom-1 -right-1 p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-colors disabled:opacity-50"
              title="Alterar Foto de Perfil"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isDemo}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'Enviando...' : 'Enviar Foto'}</span>
            </button>
          </div>
        </div>

        {/* User Full Name Input */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
            Nome Completo *
          </label>
          <input
            type="text"
            required
            disabled={isDemo}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Digite seu nome completo"
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all disabled:opacity-60"
          />
        </div>

        {/* Username Input */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
            Nome de Usuário (@username) *
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-sm font-bold text-zinc-400">@</span>
            <input
              type="text"
              required
              disabled={isDemo}
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
              placeholder="seu_usuario"
              className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all disabled:opacity-60"
            />
          </div>
        </div>

        {/* Optional Avatar URL Input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
            URL da Foto de Perfil (Opcional)
          </label>
          <input
            type="url"
            disabled={isDemo}
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all disabled:opacity-60"
          />
        </div>

        {/* Readonly Email */}
        <div className="p-3 rounded-xl bg-zinc-100/70 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 text-xs flex justify-between items-center">
          <span className="text-zinc-500 dark:text-zinc-400 font-medium">E-mail Cadastrado:</span>
          <span className="font-mono text-zinc-800 dark:text-zinc-200 font-semibold">{user.email}</span>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={isSaving || isUploading || !name.trim() || isDemo}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Salvando...</span>
              </>
            ) : successMsg ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Salvo com Sucesso!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Salvar Perfil</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
