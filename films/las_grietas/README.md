# Las grietas de mi castillo — cortometraje independiente

Proyecto personal, no asociado a publicaciones de los canales de MASK GROUP.

## Estado
Primera fase: piloto procedural 2.5D de 18 segundos. No equivale al cortometraje final.
El motor actual no incluye rigging completo, personajes basados en fotografías ni voz narrativa.
No ejecutar GitHub Actions sin comprobar cuota/minutos y autorización de coste.

## Render manual local
```bash
python -m pip install Pillow==11.3.0
python films/las_grietas/pilot.py --seconds 18
```
Requiere ffmpeg en PATH. Salida: out/las_grietas_piloto.mp4

## Próximas fases
- Rig de personajes basado en referencias autorizadas
- 24 escenas y animatic sincronizado con el poema íntegro
- Narración española natural, música y efectos
- Render por fragmentos, revisión artística y montaje 1080p
