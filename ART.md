# Sunset Keys art and tooling

## Included artwork

The Sunset Keys panorama is original AI-generated scenery for this release. The animated foreground hen renders in WebGL. The game uses the same panorama as an environment map. The artwork, names and branding are independent of other game franchises.

The following public-domain models and maps use the web-ready conversions in the original site's [asset credits](https://chicken.sala.company/README.md). They are served locally.

- [Animated chicken](https://opengameart.org/content/chicken-animated) by Čestmír Dammer, with texture based on Rick Hoppmann's photos. The game uses the Idle1 and Walk clips.
- [Mint](https://mint.gg/free-3d-models/category/cars) vehicles include the sedan, SUV, taxi, pickup, police car and box truck.
- [Poly Haven](https://polyhaven.com) shrub, hydrant, street lamp, asphalt, gravel and grass. Ground photographs and normal maps are resized to 512 pixels and encoded as WebP.

Local fonts include [Anton](anton-LICENSE.txt), [Barlow Condensed](barlow-condensed-LICENSE.txt) and [Permanent Marker](permanent-marker-LICENSE.txt). The retained 3.0 font has a [separate license](FONT-LICENSE.txt).

## Rebuilding the custom meshes

The GLBs are already checked in. From the repository root with Blender 4.3 installed, run these commands to regenerate the palm, diesel locomotive, container cars and logs.

```sh
blender -b -P tools/palm.py
blender -b -P tools/freight.py
```

The lower-detail index lists in art/lod.json reuse the original UVs and positions. To rebuild them after changing any quantized traffic or scenery meshes, install meshoptimizer 1.3.0 as a development dependency and run `node tools/lod.mjs`. The game itself does not load meshoptimizer.

The bundled [Three.js](THREE-LICENSE.txt) GLTFLoader comes from Three.js 0.160.1. It was bundled as an ES module using esbuild with three external and the imports pointed to ./three.js. All models, textures, fonts and runtime modules are included in sw.js.
