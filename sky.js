// Pixel Jet's light, brought over from its render.js: the hours of the day, a sky that doubles as the colour of far air, brushed high cloud and rays from a low sun.
// Two things differ here. "Up" turns as you drive round a planet, and each planet mixes in its own sky.
import * as T from 'three'

const { smoothstep, lerp } = T.MathUtils, rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255)
// Each hour: the sky low, middle and top (away from the sun, then towards it), distant air, high cloud lit and dim. Then sunlight and skylight
const LOOKS = {
  golden: { sky: [.93, .73, .52, 1, .76, .38, .84, .66, .56, .98, .71, .38, .50, .50, .64, .56, .36, .30, ...[0xf6d08c, 0xffe9a0, 0xa7828a, 0xdc9058].flatMap(rgb)], light: [0xffbc68, 3.9, 0xc8b8d0, 0x9a7050, 2.2], dark: 0 },
  sunset: { sky: [.80, .68, .72, .97, .83, .60, .66, .56, .70, .86, .72, .66, .46, .42, .64, .30, .24, .42, ...[0xdfb8a8, 0xf5d6a1, 0x8a78a0, 0xc19da5].flatMap(rgb)], light: [0xffdcb4, 3.3, 0xb9b0dc, 0x8a7080, 2.1], dark: 0 },
  dusk: { sky: [.46, .36, .56, .85, .47, .42, .32, .27, .48, .52, .33, .50, .20, .19, .38, .10, .08, .20, ...[0x8a6a90, 0xcf7a6a, 0x4a3b63, 0x713f60].flatMap(rgb)], light: [0xd89aa8, 1.8, 0x8f8ace, 0x5a4a70, 1.9], dark: .7 },
  night: { sky: [.17, .22, .42, .20, .26, .46, .11, .14, .32, .13, .17, .36, .07, .07, .17, .025, .035, .10, ...[0x3b436d, 0x55597a, 0x202f5b, 0x273663].flatMap(rgb)], light: [0xa8c0ff, 1.9, 0x7a90d8, 0x343a60, 2], dark: 1 },
  dawn: { sky: [.72, .62, .74, .98, .74, .62, .52, .52, .74, .80, .62, .68, .36, .38, .64, .24, .22, .40, ...[0xd7b5ad, 0xf5d6a1, 0x9380a1, 0xc19da5].flatMap(rgb)], light: [0xffc8b0, 2.7, 0xb0b0e0, 0x7a7090, 2], dark: .2 },
  day: { sky: [.76, .87, .93, .92, .91, .84, .46, .70, .92, .58, .77, .92, .20, .46, .80, .24, .38, .58, ...[0xf9f4f3, 0xfffdf5, 0xb0bccb, 0xc5cad6].flatMap(rgb)], light: [0xfff2dc, 3.6, 0xbcd0e8, 0x8a8878, 2.2], dark: 0 }
}
const DAY = 720, TIMES = [[0, 'golden', .3, -.6], [110, 'golden', .24, -.6], [160, 'sunset', .1, -.4], [205, 'dusk', -.08, 0], [250, 'night', -.5, .24], [420, 'night', -.5, .34], [470, 'dawn', .12, .05], [530, 'day', .55, -.5], [660, 'day', .55, -.5], [DAY, 'golden', .3, -.6]] // when, look, height of the sun and of the moon
export const clock = { t: 20, dark: 0 }

const now = new Float32Array(42) // what every shader reads: the ten colours above, the way to the sun, to the moon, up, and [how dark, how far out in space, how far the horizon dips]
for (const s of Object.values(T.ShaderLib)) if (s.uniforms.fogColor) s.uniforms.sky = { value: now }
export const skyNow = { value: now }
const SKY = `
uniform vec3 sky[14];
vec3 flatten(vec3 d){return normalize(d-sky[12]*dot(d,sky[12])+1e-5);}
vec3 skyCol(vec3 d){
  float e=dot(d,sky[12])+sky[13].z,y=max(e,0.),s=max(dot(flatten(d),flatten(sky[10])),0.);
  vec3 c=mix(sky[0],sky[1],s*s);c=mix(c,mix(sky[2],sky[3],s*s*s),smoothstep(.02,.34,y));c=mix(c,sky[4],smoothstep(.22,.85,y));
  return pow(c,vec3(2.2));
}`
// Far things melt into the sky that is behind them, not into one flat colour
Object.assign(T.ShaderChunk, {
  fog_pars_vertex: '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif', fog_vertex: '#ifdef USE_FOG\nvFogP=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif',
  fog_pars_fragment: `#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear,fogFar;varying vec3 vFogP;${SKY}\n#endif`,
  fog_fragment: `#ifdef USE_FOG
  float fogD=length(vFogP),thin=1.-sky[13].y;gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(sky[5],vec3(2.2)),smoothstep(fogNear*.5,fogFar*.7,fogD)*.35*thin);
  if(fogD>fogNear)gl_FragColor.rgb=mix(gl_FragColor.rgb,skyCol(vFogP/fogD),smoothstep(fogNear,fogFar,fogD)); // what is close by need not know the sky\n#endif`
})

const time = { value: 0 }, white = { value: 0 }
export const heaven = new T.Mesh(new T.SphereGeometry(4000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { sky: skyNow, time, white }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
  fragmentShader: `varying vec3 d;uniform float time,white;${SKY}
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float hs(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
  vec2 disc(vec3 n,vec3 to,float r){ // the sun and the moon are built from round-edged rows of bricks: [is there one here, how lit its stud is]
    if(dot(n,to)<.9)return vec2(0.);vec3 a=normalize(cross(sky[12],to)),b=cross(to,a);vec2 q=vec2(dot(n,a),dot(n,b))/r*7.,c=floor(q)+.5,f=fract(q)-.5;float l=length(f);
    return vec2(step(length(c),7.),.93+.07*smoothstep(.34,.3,l)-.1*smoothstep(.3,.36,l)*smoothstep(.44,.36,l)*step(f.y,.1)-.05*step(.46,max(abs(f.x),abs(f.y))));}
  void main(){
    vec3 n=normalize(d),up=sky[12],c=skyCol(n);float e=dot(n,up)+sky[13].z,out_=sky[13].y,dark=sky[13].x,night=max(dark,out_),s=dot(n,sky[10]),mo=dot(n,sky[11]);
    vec3 deep=mix(vec3(.006,.014,.026),vec3(.012,.045,.07),smoothstep(-.6,.8,n.x*.6+n.y*.5));c=mix(c,deep,out_);
    vec3 g=floor(n*130.),f=fract(n*130.)-.5;float r=h(g);c+=step(.988,r)*smoothstep(.32,.1,length(f))*(.45+.55*fract(r*91.))*vec3(1.,.95,.85)*night*mix(smoothstep(.05,.3,e),1.,out_);
    // brushed cirrus: noise stretched along one wind on a flat deck
    vec3 A=flatten(sky[10]),B=cross(up,A);vec2 p=vec2(dot(n,A),dot(n,B))/(max(e,0.)+.12);p=mat2(.88,.47,-.47,.88)*p;p.x+=time*.004;
    float a=vn(vec2(p.x*.5,p.y*5.))*.55+vn(vec2(p.x*1.1+7.,p.y*13.))*.3+vn(vec2(p.x*2.6,p.y*31.))*.15,q=a+vn(p*.55+3.)*.35-.17,show=smoothstep(.03,.2,e)*(1.-out_);
    vec3 lit=pow(mix(sky[6],sky[7],smoothstep(.2,.95,max(s,mo*dark))),vec3(2.2)),dim=pow(mix(sky[8],sky[9],smoothstep(.1,.9,s)),vec3(2.2));
    c=mix(c,dim,smoothstep(.47,.4,q)*show*.5);c=mix(c,lit,smoothstep(.57,.63,q)*show*.75);c=mix(c,mix(lit,vec3(1.,.95,.85),.5*(1.-dark)),smoothstep(.69,.72,q)*show*.8);
    float warm=smoothstep(-.12,.02,dot(sky[10],up)+sky[13].z);c+=vec3(1.,.72,.38)*(pow(max(s,0.),8.)*.12*(1.-out_)+pow(max(s,0.),50.)*.22)*warm;
    vec2 S=disc(n,sky[10],.13),M=disc(n,sky[11],.075);
    if(M.x>0.&&out_<.5)c=mix(c,vec3(.82,.86,.95)*M.y*M.y,dark);
    if(S.x>0.)c=mix(c,mix(vec3(2.,1.45,.6),vec3(2.6,2.4,1.9),smoothstep(-.05,.06,dot(n-sky[10],up)))*S.y*S.y,warm);
    gl_FragColor=vec4(mix(c,vec3(.75,.97,1.),white),1.);
  }` })); heaven.renderOrder = 1; /* after the bricks, so only the sky that shows is worked out */ heaven.frustumCulled = false

const V = () => new T.Vector3(), low = V(), v = V(), tint = new T.Color(), own = [], mixed = new T.Color()
const lift = (up, y, out) => out.copy(low).addScaledVector(up, Math.tan(y)).normalize()
// up: which way is out. out: 0 on the ground, 1 in space. look: the planet's own colours. sunDir: where the shadows come from; the sun you see stands lower, on the same side
export function setSky(dt, { up, out, look, sunDir, sun, fill, scene, eye, R, flash }) {
  clock.t = (clock.t + dt) % DAY; time.value += dt; white.value = flash; let i = 0; while (clock.t >= TIMES[i + 1][0]) i++
  const [t0, a, s0, m0] = TIMES[i], [t1, b, s1, m1] = TIMES[i + 1], A = LOOKS[a], B = LOOKS[b], k = smoothstep(clock.t, t0, t1), dark = clock.dark = lerp(A.dark, B.dark, k) * (1 - out), dip = Math.sqrt(1 - Math.min(1, R / eye) ** 2)
  for (let j = 0; j < 30; j++) now[j] = lerp(A.sky[j], B.sky[j], k)
  const bright = Math.max(now[6], now[7], now[8]) / .84, share = look.home ? .22 : .6; [look.haze, look.haze, look.sky, look.haze, look.sky].forEach((h, n) => { tint.setHex(h).getRGB(own, T.SRGBColorSpace); ['r', 'g', 'b'].forEach((c, j) => { now[n * 3 + j] = lerp(now[n * 3 + j], own[c] * bright, share * (1 - dark * .5)) }) })
  low.copy(sunDir).addScaledVector(up, -sunDir.dot(up)).normalize(); const drop = Math.min(.3, Math.asin(Math.min(1, dip)))
  lift(up, lerp(s0, s1, k) - drop, v).lerp(sunDir, out).normalize().toArray(now, 30); lift(up, lerp(m0, m1, k) - drop, v).toArray(now, 33); up.toArray(now, 36); now[39] = dark; now[40] = out; now[41] = Math.min(.35, dip)
  const [c0, i0, h0, g0, j0] = A.light, [c1, i1, h1, g1, j1] = B.light
  sun.color.set(c0).lerp(mixed.set(c1), k).lerp(mixed.set(0xfff6e6), out); sun.intensity = lerp(lerp(i0, i1, k), 3.6, out); fill.color.set(h0).lerp(mixed.set(h1), k).lerp(mixed.set(0xbcdcff), out); fill.groundColor.set(g0).lerp(mixed.set(g1), k); fill.intensity = lerp(lerp(j0, j1, k), 2, out) * .68; scene.environmentIntensity = .42 * (1 - dark * .6)
}

// The picture is drawn aside first, so the low sun can throw rays past whatever stands in front of it
export function painter(renderer, samples) {
  const size = new T.Vector2(), target = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples, resolveDepthBuffer: false }), shaft = { value: new T.Vector3() }, page = new T.Scene(), flat = new T.Camera(), at = V()
  page.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: target.texture }, shaft, shape: { value: 1 } }, vertexShader: 'varying vec2 uv_;void main(){uv_=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 uv_;uniform sampler2D t;uniform vec3 shaft;uniform float shape;
    float bayer(vec2 f){ivec2 p=ivec2(f);int x=p.x&3,y=p.y&3,q=x^y;return float(((q&1)<<3)|((y&1)<<2)|(q&2)|((y&2)>>1))/16.+.03;}
    void main(){vec3 c=texture2D(t,uv_).rgb;float b=bayer(gl_FragCoord.xy);
      if(shaft.z>.002){vec2 s=(uv_-shaft.xy)*vec2(shape,1.);float l=length(s),open=0.;if(l<.9){for(int i=0;i<8;i++){float r=min(l,.045*(float(i)+b)+.02);open+=smoothstep(.35,.85,dot(texture2D(t,shaft.xy+s/max(l,.001)*r/vec2(shape,1.)).rgb,vec3(.3,.6,.1)));}c+=vec3(1.,.6,.28)*shaft.z*open/8.*(1.-l/.9)*smoothstep(.02,.2,l);}}
      vec2 e=uv_-.5;c*=1.-dot(e,e)*.35;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(b-.5)*.012;}` }))); page.children[0].frustumCulled = false
  const draw = (scene, camera) => {
    renderer.getDrawingBufferSize(size); if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y); page.children[0].material.uniforms.shape.value = size.x / size.y
    at.fromArray(now, 30).multiplyScalar(1000).add(camera.position); const ahead = v.fromArray(now, 30).dot(camera.getWorldDirection(low)); at.project(camera)
    shaft.value.set(at.x * .5 + .5, at.y * .5 + .5, ahead > 0 ? .3 * (1 - now[39]) * (1 - now[40]) * (1 - smoothstep(Math.max(Math.abs(at.x), Math.abs(at.y)), 1, 1.5)) : 0)
    renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(page, flat)
  }
  draw.samples = n => { if (target.samples !== n) { target.samples = n; target.dispose() } }
  draw.warm = (scene, camera) => { renderer.setRenderTarget(target); renderer.compile(scene, camera); renderer.setRenderTarget(null) } // build every shader before it is needed, so the first splash or shot does not stutter
  return draw
}
