import * as THREE from 'three'
import { useEffect } from 'react'
import { useControls } from 'leva'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, ContactShadows, OrbitControls, PerspectiveCamera } from '@react-three/drei'
import Car from './Car'

export default function App() {
  const { exposure } = useControls({
    exposure: { value: 2.5, min: 0, max: 4 },
  })
  return (
    <Canvas>
      <Environment files="/4.exr" ground={{ height: 35, radius: 200, scale: 400 }} />
      <Car position={[-8, 0, -2]} scale={20} rotation-y={-Math.PI / 4} />
      <ContactShadows renderOrder={2} frames={1} resolution={2048} scale={120} blur={2} opacity={0.6} far={100} />
      <OrbitControls
          enableZoom={true}
          enablePan={false}
          minDistance={30}
          maxDistance={150}
          minPolarAngle={0.3}
          maxPolarAngle={Math.PI / 2}
          zoomSpeed={0.3}
          makeDefault
      />
      <PerspectiveCamera makeDefault position={[-100, 50, 20]} fov={40} />
      <Tone exposure={exposure}/>
      
    </Canvas>
  )
}

function Tone({ exposure }) {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const prevFrag = THREE.ShaderChunk.tonemapping_pars_fragment
    const prevTonemapping = gl.toneMapping
    const prevTonemappingExp = gl.toneMappingExposure
    
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      `float startCompression = 0.8 - 0.04;
       float desaturation = 0.15;
       vec3 CustomToneMapping( vec3 color ) {
         color *= toneMappingExposure;
         float x = min(color.r, min(color.g, color.b));
         float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
         color -= offset;
         float peak = max(color.r, max(color.g, color.b));
         if (peak < startCompression) return color;
         float d = 1. - startCompression;
         float newPeak = 1. - d * d / (peak + d - startCompression);
         color *= newPeak / peak;
         float g = 1. - 1. / (desaturation * (peak - newPeak) + 1.);
         return mix(color, vec3(1, 1, 1), g);
       }`,
    )
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = exposure
    return () => {
      // Retore on unmount or data change
      gl.toneMapping = prevTonemapping
      gl.toneMappingExposure = prevTonemappingExp
      THREE.ShaderChunk.tonemapping_pars_fragment = prevFrag
    }
  }, [exposure])
}
