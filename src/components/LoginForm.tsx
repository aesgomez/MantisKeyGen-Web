// src/components/LoginForm.tsx
import React, { useEffect, useState } from 'react';
import { Shield, User, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { LoginCredentials, UserSession } from '../types/supabase';
import { authService } from '../utils/supabase';

interface LoginFormProps {
  onLogin: (session: UserSession) => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLogin }) => {
  const [credentials, setCredentials] = useState<LoginCredentials>({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showMasterSetup, setShowMasterSetup] = useState(false);
  const [adminStatus, setAdminStatus] = useState<{
    exists: boolean;
    isUsingDefaultPassword: boolean;
    lastUpdated: string | null;
  } | null>(null);

  // Cargar estado del admin al montar el componente
  useEffect(() => {
    checkAdminStatus();
  }, []);

  const checkAdminStatus = async () => {
    try {
      const status = await authService.getAdminStatus();
      setAdminStatus(status);
      console.log('Admin status:', status);
    } catch (error) {
      console.error('Error checking admin status:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!credentials.username || !credentials.password) {
      setError('Por favor ingrese usuario y contraseña');
      return;
    }
    

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      console.log('🔐 Intentando login con:', {
      username: credentials.username,
      password: credentials.password,
      passwordLength: credentials.password.length
    });
      const session = await authService.login(credentials);
      setSuccess('¡Login exitoso!');
      setTimeout(() => {
        onLogin(session);
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMasterUser = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await authService.createMasterUser();
      setSuccess('Usuario maestro creado/actualizado exitosamente!');
      setCredentials({ username: 'admin', password: 'admin123' });
      setShowMasterSetup(false);

      // Actualizar estado
      await checkAdminStatus();

      // Mensaje informativo
      setTimeout(() => {
        setSuccess('Usa: admin / admin123 para iniciar sesión');
      }, 1000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error creando usuario maestro';
      setError(errorMessage);

      // Si es un error de seguridad, ocultar el botón de creación
      if (errorMessage.includes('No se puede restaurar')) {
        setShowMasterSetup(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const shouldShowMasterSetup = () => {
    if (!adminStatus) return true; // Mientras carga, mostrar por defecto

    // Mostrar solo si no existe admin O si existe pero usa contraseña por defecto
    return !adminStatus.exists || adminStatus.isUsingDefaultPassword;
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-emerald-900 to-teal-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 w-full max-w-md border border-white/20">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">MANTIS KeyGen</h1>
          <p className="text-green-100">Sistema de Autenticación Segura</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-500/20 border border-red-500/30 rounded-lg p-3 flex items-center animate-fadeIn">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2 flex-shrink-0" />
            <span className="text-red-100 text-sm">{error}</span>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 bg-green-500/20 border border-green-500/30 rounded-lg p-3 flex items-center animate-fadeIn">
            <CheckCircle2 className="h-5 w-5 text-green-400 mr-2 flex-shrink-0" />
            <span className="text-green-100 text-sm">{success}</span>
          </div>
        )}

        {/* Master Setup Warning */}
        {showMasterSetup && (
          <div className="mb-6 bg-yellow-500/20 border border-yellow-500/30 rounded-lg p-4 animate-fadeIn">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-yellow-400 mr-2 mt-0.5 flex-shrink-0" />
              <div className="text-yellow-100 text-sm">
                <p className="font-semibold mb-1">Configuración Inicial</p>
                <p className="mb-2">Se creará un usuario maestro con estas credenciales:</p>
                <p>Usuario: <code className="bg-black/20 px-2 py-0.5 rounded">admin</code></p>
                <p>Contraseña: <code className="bg-black/20 px-2 py-0.5 rounded">admin123</code></p>
                <p className="mt-2 text-xs text-yellow-200">⚠️ Cambie estas credenciales después del primer acceso.</p>
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        {!showMasterSetup ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-green-100 mb-2">
                Usuario
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-green-300" />
                <input
                  type="text"
                  id="username"
                  value={credentials.username}
                  onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-green-200 backdrop-blur-sm transition-all"
                  placeholder="Ingrese su usuario"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-green-100 mb-2">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-green-300" />
                <input
                  type="password"
                  id="password"
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-green-200 backdrop-blur-sm transition-all"
                  placeholder="Ingrese su contraseña"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-xl"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Shield className="h-5 w-5 mr-2" />
                  Iniciar Sesión
                </>
              )}
            </button>
          </form>
        ) : (
          <button
            onClick={handleCreateMasterUser}
            disabled={loading}
            className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-xl"
          >
            {loading ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Shield className="h-5 w-5 mr-2" />
                Crear Usuario Maestro
              </>
            )}
          </button>
        )}

        {/* <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              try {
                await authService.debugPasswordChange(
                  '64afda75-7a24-436c-bc34-20182b9e9263',
                  'Micol2022*'
                );
                setSuccess('Diagnóstico completado - revisa la consola');
              } catch (error) {
                setError('Error en diagnóstico');
              } finally {
                setLoading(false);
              }
            }}
            className="w-full bg-purple-500/20 hover:bg-purple-500/30 text-purple-100 py-2 px-4 rounded-lg font-medium transition-all duration-200 text-sm border border-purple-500/30"
          >
            🔧 Diagnóstico Cambio Contraseña
          </button>

          <button
            type="button"
            onClick={async () => {
              setLoading(true);
              try {
                const success = await authService.forceChangePassword('admin', 'Micol2022*');
                if (success) {
                  setSuccess('✅ Contraseña cambiada forzadamente a "Micol2022*"');
                  setCredentials({ username: 'admin', password: 'Micol2022*' });
                } else {
                  setError('Error en cambio forzado');
                }
              } catch (error) {
                setError('Error en cambio forzado');
              } finally {
                setLoading(false);
              }
            }}
            className="w-full bg-orange-500/20 hover:bg-orange-500/30 text-orange-100 py-2 px-4 rounded-lg font-medium transition-all duration-200 text-sm border border-orange-500/30"
          >
            🚀 Cambio Forzado a Micol2022*
          </button>
        </div> */}

        {/* Setup Toggle */}
        <div className="mt-6 pt-6 border-t border-white/10">
          {shouldShowMasterSetup() && (
            <button
              onClick={() => setShowMasterSetup(!showMasterSetup)}
              disabled={loading}
              className="w-full bg-white/5 hover:bg-white/10 text-green-100 py-2 px-4 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm border border-white/10 mb-2"
            >
              {showMasterSetup ? '← Volver al Login' : '¿Primera vez? Crear Usuario Maestro'}
            </button>
          )}

          {/* Mostrar información del estado del admin */}
          {adminStatus && adminStatus.exists && (
            <div className="text-xs text-green-200 text-center mt-2">
              {adminStatus.isUsingDefaultPassword ? (
                <div className="bg-yellow-500/20 border border-yellow-500/30 rounded p-2">
                  ⚠️ <strong>Configuración Inicial</strong><br />
                  Usuario admin existe con contraseña por defecto.<br />
                  <span className="text-yellow-300">Cambie la contraseña por seguridad.</span>
                </div>
              ) : (
                <div className="bg-green-500/20 border border-green-500/30 rounded p-2">
                  ✅ <strong>Sistema Seguro</strong><br />
                  Usuario admin con contraseña personalizada.
                </div>
              )}
            </div>
          )}

          <p className="text-xs text-green-200 mt-3 text-center opacity-75">
            Acceso seguro al sistema de generación de claves dinámicas MANTIS
          </p>
        </div>
      </div>
    </div>
  );
};