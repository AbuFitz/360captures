"""Bake the original pressure envelopes and welded perimeter seams to GLB."""
import bpy, json, math
from pathlib import Path
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for item in json.loads(Path('/tmp/360-balloon-meshes.json').read_text()):
    mesh=bpy.data.meshes.new(item['name']); mesh.from_pydata(item['vertices'],[],item['faces']); mesh.update()
    obj=bpy.data.objects.new(item['name'],mesh); bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    # Welded rims are separate physical geometry, joined into the same draw call.
    for k,points in enumerate(item['seams']):
        curve=bpy.data.curves.new('weld','CURVE'); curve.dimensions='3D'; curve.resolution_u=1
        curve.bevel_depth=.008 if item['name']!='degree' else .004; curve.bevel_resolution=2
        spline=curve.splines.new('POLY'); spline.points.add(len(points)-1)
        for p,co in zip(spline.points,points): p.co=(*co,1)
        spline.use_cyclic_u=True
        rim=bpy.data.objects.new('rim',curve); bpy.context.collection.objects.link(rim)
        bpy.ops.object.select_all(action='DESELECT'); rim.select_set(True); bpy.context.view_layer.objects.active=rim
        bpy.ops.object.convert(target='MESH')
        rim.select_set(False); obj.select_set(True); rim.select_set(True); bpy.context.view_layer.objects.active=obj; bpy.ops.object.join()
    dec=obj.modifiers.new('web mesh','DECIMATE'); dec.ratio=.22
    bpy.context.view_layer.objects.active=obj; bpy.ops.object.modifier_apply(modifier=dec.name)
    for p in obj.data.polygons: p.use_smooth=True
    bpy.ops.object.select_all(action='DESELECT')
# Preserve modelling coordinates: x/y in the artwork plane, z towards the camera.
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'public/media/balloons/360-foil.glb'),export_format='GLB',export_yup=False,export_materials='NONE',export_texcoords=False)
print('Exported original foil geometry')
