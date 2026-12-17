# DJ NES in the browser

The editable source is DJ-NES.blend. The separate web asset contains the model, booth, spinning record pivots, facial shape keys and skeletal action clips. Blender evaluates the 46 controls and constraints into 39 deforming joints. One draw each for the body, face, table and two LPs replaces hundreds of separate pieces.

To regenerate, run these commands from this directory in a checkout with Blender 4.3 and Node 22 or newer. The temporary packages are for the artist workflow only. The site already includes the optimized GLB.

```sh
blender -b DJ-NES.blend --python-exit-code 1 -P bake.py
npm install --prefix . --no-save --package-lock=false @gltf-transform/core@4.2.1 @gltf-transform/functions@4.2.1 @gltf-transform/extensions@4.2.1 meshoptimizer@0.23.0
node pack.mjs
```

Open the file's START HERE text for controls. The web clips called Present and Mix are additional arm poses sampled during export. Quiet removes the periodic vertical beat while preserving the wrist trajectories. Phone and Monitor are also baked from the same IK controls. The web scene supplies the moving phone and status LEDs.

