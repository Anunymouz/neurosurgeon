# Throwaway prototype

A quick test to check the idea: one brain and skull model from the free
BodyParts3D anatomy database (CC BY 4.0), shown in a Three.js viewer with
rotate, zoom, tap-to-label, layers and a hemisphere toggle.

This is not the real site. It skips tests and polish, and its anatomy text is
an unreviewed draft.

- View locally: `python3 -m http.server` in this folder, then open http://localhost:8000
- `brain.glb` was built by `tools/build.mjs` from the BodyParts3D "part-of" OBJ release.
- `brain.b64.txt` (not committed) is the same model as base64 text, only for the hosted preview.
