import * as T from 'three';
import packMeshes from './pack-meshes.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export function createScene(canvas, fronts, backs, length) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setClearColor(0,0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera();
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room,.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new T.AmbientLight(0xffffff,.8));
  const key = new T.DirectionalLight(0xffffff,1.1);
  key.position.set(-.6,.9,1.4);
  scene.add(key);
  // Source coordinates are pixel centres in the upright, padded packshot.
  // Front and back share the measured perimeter with the foil edge.
  const BH = 3;
  const buildWrapper = ({w,h,points,triangles,outline}) => {
    const surface = sign => {
      const positions=[], uvs=[];
      for(let i=0;i<points.length;i+=3){
        const u=(points[i]+.5)/w, v=1-(points[i+1]+.5)/h;
        positions.push((u-.5)*BH*w/h,(v-.5)*BH,sign*points[i+2]/10000);
        uvs.push(sign>0?u:1-u,v);
      }
      const indices=triangles.slice();
      // The source image has a downward y axis.
      if(sign>0)for(let i=0;i<indices.length;i+=3){
        [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    };
    const front=surface(1),back=surface(-1), positions=[],indices=[];
    for(const vertex of outline){
      for(const face of [front,back]){
        const p=face.attributes.position;
        positions.push(p.getX(vertex),p.getY(vertex),p.getZ(vertex));
      }
    }
    for(let i=0;i<outline.length;i++){
      const a=2*i,b=2*((i+1)%outline.length);
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const edge=new T.BufferGeometry();
    edge.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    edge.setIndex(indices);edge.computeVertexNormals();
    return [front,back,edge];
  };
  const geos=packMeshes.map(buildWrapper);
  const foil=['#cc883b','#437dc5','#bc2133','#c8aa7c','#78962f'];
  const toTexture = im=>{
    const tex=new T.CanvasTexture(im);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return tex;
  };
  const maps=[fronts.map(toTexture),backs.map(toTexture)];
  const shade=document.createElement('canvas');shade.width=128;shade.height=128;
  const ctx=shade.getContext('2d'), gradient=ctx.createRadialGradient(64,64,7,64,64,64);
  gradient.addColorStop(0,'#26132fa6');gradient.addColorStop(.55,'#26132f43');gradient.addColorStop(1,'#26132f00');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shadowTexture=toTexture(shade), shadowGeo=new T.PlaneGeometry(1.85,BH*1.23);
  const pool=Array.from({length},()=>{
    const group=new T.Group();
    const faces=geos[0].map((geo,index)=>{
      const mat=new T.MeshPhysicalMaterial({map:index<2?maps[index][0]:null,side:index===2?T.DoubleSide:T.FrontSide,transparent:true,alphaTest:.16,roughness:.45,metalness:0,clearcoat:.45,clearcoatRoughness:.32,envMapIntensity:.42});
      const mesh=new T.Mesh(geo,mat);group.add(mesh);return mesh;
    });
    const shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false}));
    shadow.renderOrder=-1;
    scene.add(group,shadow);
    return {group,faces,shadow};
  });
  let w=0,h=0;
  const degrees=Math.PI/180;
  const ray=new T.Raycaster();
  return {
    hit(x,y){
      ray.setFromCamera(new T.Vector2(2*x/w-1,1-2*y/h),camera);
      const hit=ray.intersectObjects(pool.filter(item=>item.group.visible).flatMap(item=>item.faces))[0];
      return hit?.object.parent.userData.j;
    },
    render(states,width,height,mobile){
      if(width!==w||height!==h){
        w=width;h=height;
        const d=Math.max(1000,Math.min(2200,1500*Math.min(w/1440,h/900)));
        camera.position.z=d;camera.fov=2*Math.atan(h/2/d)/degrees;camera.aspect=w/h;camera.near=10;camera.far=4*d;camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.75:2));renderer.setSize(w,h);
      }
      pool.forEach(({group,faces,shadow},i)=>{
        const s=states[i];
        group.visible=shadow.visible=!!s&&s.op>.018;
        if(!group.visible)return;
        const zFactor=(camera.position.z-s.z)/camera.position.z;
        const scale=s.h/BH*zFactor;
        group.userData.j=s.j;
        group.position.set((s.x-w/2)*zFactor,(h/2-s.y)*zFactor,s.z);
        group.rotation.set(s.rx*degrees,s.ry*degrees,-s.rz*degrees,'ZYX');
        group.scale.set(scale*s.sx,scale*s.sy,scale);
        faces.forEach((mesh,side)=>{
          mesh.geometry=geos[s.i][side];
          if(side<2)mesh.material.map=maps[side][s.i];
          else mesh.material.color.set(foil[s.i]);
          mesh.material.opacity=s.op;
        });
        shadow.position.copy(group.position);
        shadow.position.y-=.05*s.h;shadow.position.z-=.30*s.h;
        shadow.rotation.z=-s.rz*degrees;
        shadow.scale.set(scale*Math.max(.3,Math.abs(Math.cos(s.ry*degrees))),scale,scale);
        shadow.material.opacity=.52*s.op*s.shadow;
      });
      renderer.render(scene,camera);
    }
  };
}
