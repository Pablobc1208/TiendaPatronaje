-- Datos de prueba de PDF para validar el checkout en modo test (EPIC3).
-- SOLO para el proyecto de desarrollo en la nube. Se ejecuta a mano en el Editor SQL de Supabase Studio.
-- Nunca hay PDFs reales de Clemen en el repositorio: las rutas apuntan a ficheros ficticios.
-- Antes de pasar a producción (EPIC8), borra estas filas con el DELETE comentado al final.

INSERT INTO archivos_variante (variante_id, ruta_pdf)
SELECT v.id, 'pruebas/' || v.id || '.pdf'
FROM variantes_producto v
JOIN productos p ON p.id = v.producto_id
WHERE p.activo = true
ON CONFLICT (variante_id) DO NOTHING;

-- Limpieza antes de EPIC8:
-- DELETE FROM archivos_variante WHERE ruta_pdf LIKE 'pruebas/%';
