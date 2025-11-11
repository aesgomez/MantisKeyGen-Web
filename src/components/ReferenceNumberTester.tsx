import React, { useState } from 'react';
import { TestTube, ArrowRightLeft, Copy, Check } from 'lucide-react';
import { MantisKeyGen } from '../utils/mantisKeyGen';

export const ReferenceNumberTester: React.FC = () => {
  const [timestamp, setTimestamp] = useState<string>('1752149223');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [decodedTimestamp, setDecodedTimestamp] = useState<number | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const keygen = new MantisKeyGen(1);

  const generateReference = () => {
    if (!timestamp) {
      alert('Por favor, ingrese un timestamp');
      return;
    }

    const reference = keygen.generateReferenceNumber(timestamp);
    setReferenceNumber(reference);
  };

  const decodeReference = () => {
    if (!referenceNumber) {
      alert('Por favor, ingrese un número de referencia');
      return;
    }

    const decoded = keygen.decodeReferenceNumber(referenceNumber);
    setDecodedTimestamp(decoded);
  };

  const testFullCycle = () => {
    if (!timestamp) {
      alert('Por favor, ingrese un timestamp');
      return;
    }

    const reference = keygen.generateReferenceNumber(timestamp);
    const decoded = keygen.decodeReferenceNumber(reference);
    
    setReferenceNumber(reference);
    setDecodedTimestamp(decoded);
  };

  const copyValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(value);
      setTimeout(() => setCopiedValue(null), 2000);
    } catch (error) {
      console.error('Error copiando valor:', error);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
        <TestTube className="h-6 w-6 mr-2 text-purple-500" />
        Probador de Conversión de Números de Referencia
      </h2>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="timestamp" className="block text-sm font-medium text-gray-700 mb-2">
              Timestamp Original
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                id="timestamp"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                placeholder="Ej: 1752149223"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                onClick={() => copyValue(timestamp)}
                className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                title="Copiar timestamp"
              >
                {copiedValue === timestamp ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4 text-gray-500" />
                )}
              </button>
            </div>
            {timestamp && (
              <p className="text-xs text-gray-500 mt-1">
                📅 {formatDate(parseInt(timestamp))}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="referenceNumberTest" className="block text-sm font-medium text-gray-700 mb-2">
              Número de Referencia
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                id="referenceNumberTest"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Ej: 175-214-922-3"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                onClick={() => copyValue(referenceNumber)}
                className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                title="Copiar referencia"
              >
                {copiedValue === referenceNumber ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4 text-gray-500" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={generateReference}
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 text-white py-2 px-4 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-700 transition-all duration-200"
          >
            <ArrowRightLeft className="h-4 w-4 mr-2 inline" />
            Generar Referencia
          </button>
          
          <button
            onClick={decodeReference}
            className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-2 px-4 rounded-lg font-semibold hover:from-indigo-600 hover:to-purple-700 transition-all duration-200"
          >
            <ArrowRightLeft className="h-4 w-4 mr-2 inline rotate-180" />
            Decodificar Referencia
          </button>
          
          <button
            onClick={testFullCycle}
            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-2 px-4 rounded-lg font-semibold hover:from-green-600 hover:to-emerald-700 transition-all duration-200"
          >
            <TestTube className="h-4 w-4 mr-2 inline" />
            Prueba Completa
          </button>
        </div>

        {decodedTimestamp && (
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Resultado de la Prueba</h3>
            <div className="space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Timestamp Original:</p>
                  <p className="font-mono text-lg font-bold text-purple-600">{timestamp}</p>
                  <p className="text-xs text-gray-500">📅 {formatDate(parseInt(timestamp))}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Timestamp Decodificado:</p>
                  <p className="font-mono text-lg font-bold text-purple-600">{decodedTimestamp}</p>
                  <p className="text-xs text-gray-500">📅 {formatDate(decodedTimestamp)}</p>
                </div>
              </div>
              
              <div className="mt-4 p-3 rounded-lg border-2 border-dashed">
                <p className="text-sm text-gray-600">Número de Referencia:</p>
                <p className="font-mono text-lg font-bold text-indigo-600">{referenceNumber}</p>
              </div>

              <div className="mt-4">
                {parseInt(timestamp) === decodedTimestamp ? (
                  <div className="flex items-center text-green-600">
                    <Check className="h-5 w-5 mr-2" />
                    <span className="font-semibold">✅ ¡CONVERSIÓN CORRECTA! Los timestamps coinciden.</span>
                  </div>
                ) : (
                  <div className="text-red-600">
                    <p className="font-semibold">❌ ERROR: Los timestamps no coinciden.</p>
                    <p className="text-sm">
                      Diferencia: {Math.abs(parseInt(timestamp) - decodedTimestamp)} segundos
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};