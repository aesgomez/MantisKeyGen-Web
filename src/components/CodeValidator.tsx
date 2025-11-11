import React, { useState } from 'react';
import { Shield, CheckCircle, XCircle } from 'lucide-react';
import { MantisKeyGen } from '../utils/mantisKeyGen';
import { ValidationResult } from '../types/mantis';
import { databaseService } from '../utils/supabase';

interface CodeValidatorProps {
  selectedDeviceId?: number;
}

export const CodeValidator: React.FC<CodeValidatorProps> = ({ selectedDeviceId }) => {
  const [deviceId, setDeviceId] = useState<string>('');
  const [deviceName, setDeviceName] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [validated, setValidated] = useState(false);

  const keygen = new MantisKeyGen(1);

  // Update deviceId when selectedDeviceId changes
  React.useEffect(() => {
    if (selectedDeviceId) {
      setDeviceId(selectedDeviceId.toString());
      // Load device name
      loadDeviceName(selectedDeviceId);
    }
  }, [selectedDeviceId]);

  const loadDeviceName = async (id: number) => {
    try {
      const device = await databaseService.getDevice(id);
      setDeviceName(device?.name || '');
    } catch (error) {
      console.error('Error loading device name:', error);
      setDeviceName('');
    }
  };

  const validateCode = async () => {
    if (!deviceId || !deviceId.match(/^\d+$/)) {
      alert('Por favor, ingrese un ID de dispositivo válido (solo números)');
      return;
    }

    if (!code || code.length !== 6 || !code.match(/^\d+$/)) {
      alert('Por favor, ingrese un código de 6 dígitos válido');
      return;
    }

    setLoading(true);
    try {
      const deviceIdNumber = parseInt(deviceId);
      
      // Obtener el dispositivo para verificar que existe
      const device = await databaseService.getDevice(deviceIdNumber);
      if (!device) {
        alert('Dispositivo no encontrado');
        setLoading(false);
        return;
      }

      const deviceSecret = await keygen.generateDeviceSecret(deviceIdNumber);
      const timestamp = Math.floor(Date.now() / 1000);
      const validationResult = await keygen.validateTOTP(code, timestamp, deviceSecret);
      setResult(validationResult);
      setValidated(true);
      
      // Record the validation request in database
      try {
        await databaseService.recordKeyRequest({
          device_id: deviceIdNumber,
          request_type: 'VALIDATION',
          timestamp: timestamp,
          reference_number: undefined,
          generated_code: code,
          success: validationResult.isValid,
          requested_by: undefined // Puedes agregar el ID del usuario si está disponible
        });
      } catch (dbError) {
        console.error('Error recording validation:', dbError);
        // Don't fail the validation if DB recording fails
      }
    } catch (error) {
      console.error('Error validando código:', error);
      alert('Error al validar el código');
    } finally {
      setLoading(false);
    }
  };

  const handleDeviceIdChange = (value: string) => {
    setDeviceId(value);
    if (value && value.match(/^\d+$/)) {
      loadDeviceName(parseInt(value));
    } else {
      setDeviceName('');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
        <Shield className="h-6 w-6 mr-2 text-green-500" />
        Validador de Código TOTP
      </h2>

      <div className="space-y-4">
        <div>
          <label htmlFor="deviceIdValidate" className="block text-sm font-medium text-gray-700 mb-2">
            Selección de Dispositivo
          </label>
          <div className="space-y-2">
            <input
              type="text"
              id="deviceIdValidate"
              value={deviceId}
              onChange={(e) => handleDeviceIdChange(e.target.value)}
              placeholder="ID del dispositivo (ej. 12345)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            {deviceName && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-2">
                <span className="text-sm text-green-700">
                  <strong>Dispositivo:</strong> {deviceName}
                </span>
              </div>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="codeValidate" className="block text-sm font-medium text-gray-700 mb-2">
            Código a Validar
          </label>
          <input
            type="text"
            id="codeValidate"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Ej: 123456"
            maxLength={6}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent font-mono text-lg text-center"
          />
          <p className="text-xs text-gray-500 mt-1">Ingresa el código de 6 dígitos</p>
        </div>

        <button
          onClick={validateCode}
          disabled={loading || !deviceId || !code}
          className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {loading ? (
            <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Shield className="h-5 w-5 mr-2" />
              Validar Código
            </>
          )}
        </button>

        {validated && result && (
          <div className="mt-6">
            <div className={`p-4 rounded-lg ${
              result.isValid 
                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200' 
                : 'bg-gradient-to-r from-red-50 to-pink-50 border border-red-200'
            }`}>
              <div className="flex items-center mb-2">
                {result.isValid ? (
                  <CheckCircle className="h-6 w-6 text-green-500 mr-2" />
                ) : (
                  <XCircle className="h-6 w-6 text-red-500 mr-2" />
                )}
                <h3 className={`text-lg font-semibold ${
                  result.isValid ? 'text-green-800' : 'text-red-800'
                }`}>
                  {result.isValid ? 'Código VÁLIDO' : 'Código INVÁLIDO'}
                </h3>
              </div>
              
              <p className={`text-sm ${
                result.isValid ? 'text-green-700' : 'text-red-700'
              }`}>
                {result.isValid 
                  ? `Código ${code} es válido para dispositivo ${deviceId}${deviceName ? ` (${deviceName})` : ''}${result.windowOffset !== undefined ? ` (ventana ${result.windowOffset > 0 ? '+' : ''}${result.windowOffset})` : ''}`
                  : `Código ${code} es inválido para dispositivo ${deviceId}${deviceName ? ` (${deviceName})` : ''}`
                }
              </p>
            </div>

            {!result.isValid && result.currentCodes && (
              <div className="mt-4 bg-gray-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Códigos Válidos Actuales</h3>
                <div className="space-y-2">
                  {Object.entries(result.currentCodes).map(([key, validCode]) => (
                    <div key={key} className="flex items-center">
                      <span className="text-sm text-gray-600 w-20 capitalize">
                        {key === 'actual' ? 'ACTUAL' : key}:
                      </span>
                      <span className={`text-lg font-mono font-bold ${
                        key === 'actual' ? 'text-blue-600' : 'text-gray-700'
                      }`}>
                        {validCode}
                      </span>
                      {key === 'actual' && (
                        <span className="ml-2 text-yellow-500">⭐</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};