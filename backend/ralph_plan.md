# Ralph Loop Plan - Migración a PostgreSQL y Testing

## Tareas Pendientes

- [x] 1. Analizar `database.py`, `config.py` y el código en general para verificar la configuración de PostgreSQL y adaptaciones (búsqueda de consultas crudas específicas de SQLite).
- [x] 2. Configurar entorno de pruebas, dependencias (como pytest, httpx).
- [x] 3. Crear estructura de tests y archivo de configuración (`tests/conftest.py`).
- [x] 4. Escribir tests de integración básicos para endpoints (ej. health, auth).
- [x] 5. Ejecutar tests, capturar feedback y reparar código/tests.
- [x] 6. Verificar compatibilidad total con PostgreSQL (sin errores de sintaxis).
- [x] 7. Escribir y ejecutar tests automatizados para rutas críticas: Autenticación, Perfiles médicos, QR y Alertas de emergencia (mocks configurados).

## Registro de Ejecución y Feedback
(Actualizado: 2023-XX-XX)
- Se han creado tests de auth, donde se incluyó un mock para `send_verification_email`.
- Se han creado tests de medical profile con un usuario de prueba dinámico para evitar conflictos en BD en memoria compartida.
- Se han creado tests de QR code comprobando la generación de hashes únicos.
- Se han creado tests de alertas de emergencia comprobando el rate limit y haciendo mock de `process_background_notifications`. Todos los tests pasaron exitosamente.
