# Offline renders of the exact in-game mesh, not a browser or a replacement asset.
import bpy, json, sys, math, os
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
source,out=args[0:2]
views=args[2:] or ['front','rear','side']
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
data=json.load(open(source)); mats={}; textures={}
for key,t in data.get('textures',{}).items():
 im=bpy.data.images.new(key,width=t['width'],height=t['height'],alpha=True);im.colorspace_settings.name='Non-Color';im.pixels=[v/255 if i%4==3 else ((v/255)/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for i,v in enumerate(t['data'])];im.pack();textures[key]=(im,t['repeat'])
for m in data['meshes']:
 p=m['p'];verts=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)];ix=m['indices'];faces=[ix[i:i+3] for i in range(0,len(ix),3)]
 mesh=bpy.data.meshes.new(m['name']);mesh.from_pydata(verts,[],faces);mesh.update();obj=bpy.data.objects.new(m['name'],mesh);bpy.context.collection.objects.link(obj)
 for face in mesh.polygons:face.use_smooth=True
 if 'n' in m:
  n=m['n'];mesh.normals_split_custom_set_from_vertices([(n[i],-n[i+2],n[i+1]) for i in range(0,len(n),3)])
 if m.get('uv'):
  uv=mesh.uv_layers.new(name='UVMap')
  for loop in mesh.loops: uv.data[loop.index].uv=m['uv'][loop.vertex_index*2:loop.vertex_index*2+2]
 key=tuple(m['color']+[m['metalness'],m['roughness'],m['alpha']]+m['em']+[m.get('map')])
 if key not in mats:
  mat=bpy.data.materials.new(m['name']);mat.use_nodes=True;n=mat.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*m['color'],1);n.inputs['Metallic'].default_value=m['metalness'];n.inputs['Roughness'].default_value=m['roughness']
  if m.get('map') in textures:
   im,repeat=textures[m['map']];tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=im;coord=mat.node_tree.nodes.new('ShaderNodeTexCoord');mapping=mat.node_tree.nodes.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(*repeat,1);mat.node_tree.links.new(coord.outputs['UV'],mapping.inputs[0]);mat.node_tree.links.new(mapping.outputs[0],tex.inputs[0]);mat.node_tree.links.new(tex.outputs['Color'],n.inputs['Base Color'])
  n.inputs['Emission Color'].default_value=(*m['em'],1);n.inputs['Emission Strength'].default_value=1
  if m['paint']:n.inputs['Coat Weight'].default_value=.75;n.inputs['Coat Roughness'].default_value=.15
  if m['alpha']<.8:
   tr=mat.node_tree.nodes.new('ShaderNodeBsdfTransparent');mix=mat.node_tree.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=m['alpha'];mat.node_tree.links.new(tr.outputs[0],mix.inputs[1]);mat.node_tree.links.new(n.outputs[0],mix.inputs[2]);mat.node_tree.links.new(mix.outputs[0],mat.node_tree.nodes.get('Material Output').inputs['Surface'])
  mats[key]=mat
 obj.data.materials.append(mats[key])
bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;mat=bpy.data.materials.new('stage');mat.diffuse_color=(.045,.055,.065,1);mat.use_nodes=True;n=mat.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(.045,.055,.065,1);n.inputs['Roughness'].default_value=.32;floor.data.materials.append(mat);floor.location.z=-.002
world=bpy.context.scene.world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.30,.38,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45
for name,pos,power,size,color in [('key',(3,-4,6),1400,5,(1,.93,.85)),('rim',(-4,3,4),1500,4,(.77,.87,1)),('soft',(1,5,5),1100,3,(1,1,1))]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=size;light.color=color;o=bpy.data.objects.new(name,light);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=7.1;scene=bpy.context.scene;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.resolution_x=1000;scene.render.resolution_y=650;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.render.threads_mode='FIXED';scene.render.threads=6
os.makedirs(out,exist_ok=True)
for view in views:
 cam.location={'front':(5,-7,3),'rear':(5,7,2.8),'side':(8,0,1.65),'top':(0,0,9)}[view];cam.rotation_euler=(Vector((0,0,.65))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=out+'/'+data['type']+'-'+view+'.png';bpy.ops.render.render(write_still=True)
