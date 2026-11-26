import * as T from 'three';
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
  const BH = 2.78;
  const makeGeometry = sign => {
    const geo = new T.PlaneGeometry(1,BH,30,64);
    const uv=geo.attributes.uv, points=geo.attributes.position;
    for(let i=0;i<points.count;i++){
      const u=uv.getX(i), v=uv.getY(i), e=Math.min(v,1-v);
      const across=Math.pow(Math.max(0,1-Math.pow(Math.abs(2*u-1),2.6)),.62);
      const along=Math.pow(Math.min(1,Math.max(0,(e-.062)/.11)),.7);
      const z=e<.062?.005+.006*Math.abs(Math.sin(u*Math.PI*34)):.01+.118*across*along+.004*Math.sin(23*u+31*v)*across;
      points.setZ(i,sign*z);
      if(sign<0) uv.setX(i,1-u);
    }
    if(sign<0){
      const ix=geo.index.array;
      for(let i=0;i<ix.length;i+=3) [ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
    }
    geo.computeVertexNormals();
    return geo;
  };
  const geos=[makeGeometry(1),makeGeometry(-1)];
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
    const faces=geos.map((geo,index)=>{
      const mat=new T.MeshPhysicalMaterial({map:maps[index][0],transparent:true,alphaTest:.16,roughness:.45,metalness:0,clearcoat:.45,clearcoatRoughness:.32,envMapIntensity:.42});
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
          mesh.material.map=maps[side][s.i];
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
