import { useState } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { ShieldCheck } from 'lucide-react';

export default function ConsentModal() {
  const { profile, updateConsent } = useAuthStore();
  const [saving, setSaving] = useState(false);

  if (!profile || profile.dataConsent) return null;

  const handleAccept = async () => {
    setSaving(true);
    try {
      await updateConsent(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center">
            <ShieldCheck size={24} className="text-brand-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Autorización de Tratamiento de Datos
            </h2>
            <p className="text-sm text-gray-500">Ley 1581 de 2012</p>
          </div>
        </div>

        <div className="text-sm text-gray-600 space-y-3 mb-6 max-h-60 overflow-y-auto">
          <p>
            En cumplimiento de la Ley 1581 de 2012 y el Decreto 1377 de 2013,
            el SENA como responsable del tratamiento de sus datos personales,
            solicita su autorización para recolectar, almacenar y utilizar la
            siguiente información:
          </p>
          <p><strong>Datos recolectados:</strong> Nombre completo, correo electrónico
            institucional, teléfono (opcional) y rol dentro del sistema.</p>
          <p><strong>Finalidad:</strong> Gestión del inventario del restaurante
            académico, control de acceso al sistema, asignación de recursos por
            curso y trazabilidad de operaciones.</p>
          <p><strong>Derechos:</strong> Usted tiene derecho a conocer, actualizar,
            rectificar y solicitar la supresión de sus datos personales. Puede
            ejercer estos derechos desde su perfil o contactando al responsable
            del tratamiento.</p>
          <p>
            Para más información, consulte nuestra{' '}
            <Link to="/privacy" className="text-brand-600 underline" target="_blank">
              Política de Tratamiento de Datos
            </Link>.
          </p>
        </div>

        <button
          onClick={handleAccept}
          disabled={saving}
          className="btn-primary w-full justify-center"
        >
          {saving ? 'Guardando...' : 'Acepto el tratamiento de mis datos'}
        </button>

        <p className="text-xs text-gray-400 mt-3 text-center">
          No podrá usar el sistema sin aceptar esta autorización.
        </p>
      </div>
    </div>
  );
}
