# Throwaway prototype: surgical approach

A quick test of a "surgery" mode: a 7-step walkthrough of a right frontal
craniotomy to a simulated deep frontal tumour. The skull opens, the dura folds
away, a corridor is cut to the tumour and it is removed, with structures at
risk highlighted and their distances measured on the model.

Anatomy is BodyParts3D (CC BY 4.0), built by `../prototype/tools/build.mjs`
with the `arteries` option. The tumour is synthetic. The step text is an
unreviewed draft, not surgical guidance.

View locally: `python3 -m http.server` in this folder, then open http://localhost:8000
