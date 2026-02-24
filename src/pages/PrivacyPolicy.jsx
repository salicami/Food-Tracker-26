import PageHeader from '../components/PageHeader';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Política de Tratamiento de Datos Personales" />

      <div className="card prose prose-sm max-w-none">
        <p className="text-gray-500 text-xs mb-6">Última actualización: Febrero 2026</p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">1. Responsable del tratamiento</h3>
        <p className="text-sm text-gray-600 mb-4">
          Servicio Nacional de Aprendizaje — SENA<br />
          Restaurante Académico — Centro de Formación<br />
          Sistema Food Tracker — Gestión de Inventario
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">2. Marco legal</h3>
        <p className="text-sm text-gray-600 mb-4">
          Esta política se rige por la Ley Estatutaria 1581 de 2012, el Decreto 1377 de 2013 y demás
          normas concordantes sobre protección de datos personales en Colombia.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">3. Datos recolectados</h3>
        <p className="text-sm text-gray-600 mb-4">
          El sistema recolecta exclusivamente: nombre completo, correo electrónico institucional,
          número de teléfono (opcional) y rol dentro del sistema. No se recolectan datos sensibles
          como número de cédula, dirección de domicilio, datos biométricos ni información financiera personal.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">4. Finalidad del tratamiento</h3>
        <p className="text-sm text-gray-600 mb-4">
          Los datos personales serán utilizados exclusivamente para: gestión del inventario del restaurante
          académico, control de acceso al sistema por roles, asignación de recursos por curso,
          generación de registros de auditoría y trazabilidad de operaciones del inventario.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">5. Derechos del titular</h3>
        <p className="text-sm text-gray-600 mb-4">
          De acuerdo con el artículo 8 de la Ley 1581, usted tiene derecho a:
          conocer, actualizar y rectificar sus datos personales; solicitar prueba de la autorización
          otorgada; ser informado sobre el uso de sus datos; revocar la autorización y/o solicitar
          la supresión de sus datos; acceder gratuitamente a sus datos. Estos derechos pueden
          ejercerse desde la sección "Mi Perfil" del sistema o mediante solicitud escrita al responsable
          del tratamiento.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">6. Seguridad</h3>
        <p className="text-sm text-gray-600 mb-4">
          El sistema implementa las siguientes medidas de seguridad: autenticación por credenciales,
          control de acceso basado en roles, cifrado en tránsito (HTTPS/TLS),
          reglas de seguridad a nivel de base de datos, y registro de auditoría de todas las operaciones.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">7. Vigencia</h3>
        <p className="text-sm text-gray-600 mb-4">
          Los datos personales serán tratados mientras dure la relación del titular con el SENA
          y hasta que el titular solicite su supresión. Los registros de auditoría se mantienen
          según las políticas de retención institucional.
        </p>

        <h3 className="text-base font-semibold text-gray-800 mt-6 mb-2">8. Contacto</h3>
        <p className="text-sm text-gray-600 mb-4">
          Para consultas o reclamos relacionados con el tratamiento de datos personales,
          puede dirigirse al Oficial de Protección de Datos del SENA o al administrador
          del sistema Food Tracker.
        </p>
      </div>
    </div>
  );
}
