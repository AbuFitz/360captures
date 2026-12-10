import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const file=new URL('../../public/media/balloons/360-foil.glb', import.meta.url).pathname;
const doc=await io.read(file);await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));await io.write(file,doc);
