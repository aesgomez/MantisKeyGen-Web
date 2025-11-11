import React, { SyntheticEvent } from 'react';
import { Shield, Lock, User, LogOut } from 'lucide-react';
import { User as UserType } from '../types/auth';
import logoEnel from '../images/app_icon_foreground.png';

interface HeaderProps {
  user?: UserType;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  function handleLogoError(event: SyntheticEvent<HTMLImageElement, Event>): void {
    console.error('Error loading logo image');
    event.currentTarget.style.display = 'none';
  }

  const formatUserRoles = (primaryRole?: string, secondaryRole?: string): string => {
    // Función segura que maneja valores undefined
    const formatRole = (role?: string): string => {
      if (!role) return 'Sin rol';
      return role.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const formattedPrimary = formatRole(primaryRole);

    if (secondaryRole) {
      const formattedSecondary = formatRole(secondaryRole);
      return `${formattedPrimary} | ${formattedSecondary}`;
    }

    return formattedPrimary;
  };

  const getRoleBadgeColor = (role?: string): string => {
    if (!role) {
      return 'bg-white/20 text-green-200 border-white/30';
    }

    switch (role.toLowerCase()) {
      case 'admin':
        return 'bg-red-400/20 text-red-200 border-red-400/30';
      case 'supervisor':
        return 'bg-blue-400/20 text-blue-200 border-blue-400/30';
      case 'operator':
        return 'bg-green-400/20 text-green-200 border-green-400/30';
      case 'viewer':
        return 'bg-gray-400/20 text-gray-200 border-gray-400/30';
      default:
        return 'bg-white/20 text-green-200 border-white/30';
    }
  };

  return (
    <header className="bg-gradient-to-r from-green-600 to-green-800 text-white shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo Section - Left Side */}
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/30 shadow-2xl hover:bg-white/15 transition-all duration-300 hover:scale-105">
                <img
                  src={logoEnel}
                  alt="MANTIS KeyGen Logo"
                  className="h-14 w-12 object-cover object-center filter drop-shadow-lg rounded-lg"
                  onError={handleLogoError}
                  style={{
                    imageRendering: 'crisp-edges',
                  }}
                />
              </div>
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center space-x-3">
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold tracking-tight bg-gradient-to-r from-white to-green-100 bg-clip-text text-transparent">
                    MANTIS KeyGen
                  </h1>
                  <p className="text-green-100 text-sm font-medium mt-1 tracking-wide">
                    Sistema de Claves Dinámicas
                  </p>
                </div>
                <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm border border-white/30 shadow-lg">
                  <Shield className="h-6 w-6 text-green-100" />
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Logo and Title */}
          <div className="flex items-center sm:hidden space-x-2">
            <div className="bg-white/10 p-2 rounded-xl backdrop-blur-md border border-white/30">
              <img
                src={logoEnel}
                alt="MANTIS Logo"
                className="h-8 w-7 object-cover object-center filter drop-shadow-md rounded"
                onError={handleLogoError}
              />
            </div>
            <h1 className="text-xl font-bold">MANTIS</h1>
          </div>

          {/* Right Side - User Info and Actions */}
          <div className="flex items-center space-x-3">
            {user && (
              <div className="hidden md:flex items-center space-x-3 bg-white/10 px-5 py-3 rounded-2xl backdrop-blur-md border border-white/30 shadow-lg">
                <div className="bg-white/20 p-2 rounded-xl border border-white/20">
                  <User className="h-5 w-5 text-green-100" />
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-white">{user.username}</div>
                  <div className="flex items-center space-x-1">
                    <span className={`text-xs px-2 py-1 rounded-md border font-medium ${getRoleBadgeColor(user.primary_role)}`}>
                      {formatUserRoles(user.primary_role, user.secondary_role)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile User Info */}
            {user && (
              <div className="flex md:hidden items-center space-x-2 bg-white/10 px-3 py-2 rounded-xl backdrop-blur-md border border-white/30">
                <div className="bg-white/20 p-1.5 rounded-lg border border-white/20">
                  <User className="h-4 w-4 text-green-100" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">{user.username}</div>
                  <div className={`text-xs px-1.5 py-0.5 rounded border font-medium ${getRoleBadgeColor(user.primary_role)}`}>
                    {/* Versión segura para mobile también */}
                    {user.primary_role ? 
                      user.primary_role.charAt(0).toUpperCase() + user.primary_role.slice(1).toLowerCase() 
                      : 'Sin rol'
                    }
                  </div>
                </div>
              </div>
            )}

            <div className="hidden sm:flex items-center space-x-2 bg-white/10 px-4 py-3 rounded-2xl backdrop-blur-md border border-white/30 shadow-lg">
              <div className="bg-green-400/20 p-1.5 rounded-lg">
                <Lock className="h-4 w-4 text-green-200" />
              </div>
              <span className="text-sm font-semibold text-white">Seguro</span>
            </div>

            {user && onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center space-x-2 bg-red-500/20 hover:bg-red-500/40 px-4 py-3 rounded-2xl backdrop-blur-md border border-red-400/30 transition-all duration-300 hover:scale-105 hover:shadow-lg group"
                title="Cerrar Sesión"
              >
                <div className="bg-red-400/20 p-1.5 rounded-lg group-hover:bg-red-400/30 transition-colors">
                  <LogOut className="h-4 w-4 text-red-200" />
                </div>
                <span className="hidden sm:inline text-sm font-semibold text-white">Cerrar Sesión</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};