import * as THREE from 'three'

// All the shells of buttercream are drawn along their own curved nozzle path.
// The inner cone remains visible as a darker colour between the layers.
const tau = Math.PI * 2
const { sin, cos, sqrt } = Math
const cache = {}
const finish = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness })

const glaze = {
  pine: finish(0x287352, .5),
  mint: finish(0x378264, .51),
  base: finish(0x1d583d, .62),
  vanilla: finish(0xfff9ea, .55),
  milk: finish(0xe9f0e2, .54),
  red: finish(0xd11328, .26),
  gold: finish(0xffb33b, .27, .45),
  caramel: finish(0xffb92d, .32, .25)
}

function surface() {
  const pos = [], uv = [], idx = []
  return {
    add(cols, rows, wrap, point) {
      const start = pos.length / 3, n = wrap ? cols : cols + 1
      for (let j = 0; j <= rows; ++j) {
        for (let i = 0; i < n; ++i) {
          const u = i/cols, v = j/rows
          pos.push(...point(u, v, j))
          uv.push(u,v)
          if (i < cols && j < rows) {
            const a = start + j * n + i, b = start + j * n + (i+1) % n
            idx.push(a,b,a+n,b,b+n,a+n)
          }
        }
      }
    },
    geometry() {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      geometry.setIndex(idx)
      geometry.computeVertexNormals()
      return geometry
    }
  }
}

function star() {
  const path = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const theta = Math.PI * i / 5
    const radius = i % 2 ? .037 : .080
    path[i ? 'lineTo' : 'moveTo'](radius * sin(theta), radius * cos(theta))
  }
  path.closePath()
  const geo = new THREE.ExtrudeGeometry(path, {
    depth:.014, bevelSize:.008, bevelThickness:.009, bevelSegments:4
  })
  geo.center()
  return geo
}

function makeGeometry() {
  let seq = 981232
  const rand = () => (seq = (Math.imul(seq,1664525) + 1013904223) >>> 0) / 4294967296
  const jitter = () => rand() * 2 - 1
  const body = surface(), leaves = [surface(), surface()], snow = surface()
  const candy = []
  // Number of shells, height, radius at the tip, shell length and thickness.
  const tiers = [
    [12, .130, .291, .175, .077],
    [11, .248, .254, .170, .075],
    [10, .367, .219, .163, .072],
    [ 9, .478, .184, .151, .068],
    [ 7, .585, .151, .139, .064],
    [ 6, .679, .117, .123, .058],
    [ 4, .759, .082, .098, .051]
  ]
  const profile = [.01,.54,.79,.96,1,.99,.935,.85,.77,.625,.435,.22,.002]

  for (let level = 0; level < tiers.length; level++) {
    const [count, h, radius, length, size] = tiers[level]
    const phase = level * 1.49
    for (let k=0; k<count; k++) {
      const a = (k + .05*jitter())*tau/count + phase
      const r = radius + jitter() * .009
      const y = h + jitter() * .006
      const fall = size * (1.49 + jitter() * .12)
      const skew = (.5+jitter()*.61) * .045
      const phase0 = rand()*tau
      const sweep = t => t * (.66 + t * .34)
      function shell(t, theta, width) {
        const slope = fall * (.66+.68*t) / length
        const rise = width * cos(theta) / sqrt(1+slope*slope)
        const dr = r - length * (1-t) + slope * rise
        const side = width * sin(theta) + skew * t*t*t
        return [dr*cos(a) - side*sin(a), y - fall*sweep(t) + rise, dr*sin(a) + side*cos(a)]
      }
      const thickness = size * (1 + jitter() * .06)
      leaves[rand() < .72 ? 0 : 1].add(30, 12, true, (u,t,j) => {
        const theta = u*tau + phase0 + 1.08*t*t
        const fold = 1 - .194*cos(6*u*tau) - .036*cos(12*u*tau) + .019*sin(2*theta+t*9)
        return shell(t,theta,thickness*profile[j]*fold)
      })
      // A soft spoonful of icing draped unevenly over selected branches.
      if ((k + level) % 3 === 0 || rand() < .13) {
        const tilt = jitter() * .34
        const extent = 1.16 + rand() * .39
        snow.add(13,10,false,(u,v) => {
          const arc = (u*2 - 1)
          const theta = tilt + arc * extent + .08*sin(v*5)
          const t = .26 + .56*v + .055*cos(arc*6+k)*v - .07*arc*arc
          const j = Math.floor(t * 12)
          const section = THREE.MathUtils.lerp(profile[j],profile[j+1] ?? 0,t*12-j)
          const mound = (.35 + .035*sin(arc*9 + v*3)) * (1 - arc**4) * (1 - (2*v-1)**4)
          const ridge = cos(6 * (theta - phase0 - 1.08*t*t))
          return shell(t, theta, thickness * (section * (1.02 - .075*ridge) + mound - .082))
        })
      }
      if ((k+level) % 3 === 1 || (k+level) % 3 === 2 && rand()<.17) {
        const red = (k+level*3) % 2 === 0
        candy.push({ red, pos: shell(.64, jitter()*.56, thickness*(red ? .986 : .889)), size: (red ? .023 : .018) * (1 + jitter()*.18) })
      }
    }
  }

  body.add(36, 16, true, (u,t) => {
    const a = -tau*u + 1.3*t
    const r = (.212*(1-t) + .023*sin(t*Math.PI*.99)) * (1 + .06*sin(12*a+t*8))
    return [r*cos(a), .017 + .748*t, r*sin(a)]
  })
  leaves[0].add(36, 12, true, (u,t,j) => {
    const a = -tau*u + t*t
    const r = .059*profile[j]*(1 - .15*cos(u*tau*6))
    return [r*cos(a) + .022*t*t, .685 + .19*t, r*sin(a)]
  })
  return {
    body:body.geometry(), branches:leaves.map(s => s.geometry()), snow:snow.geometry(),
    ball:new THREE.SphereGeometry(1,12,8), star:star(), candy
  }
}

let forms
function assemble(white) {
  forms ??= makeGeometry()
  const g = new THREE.Group()
  function mesh(geo, mat) {
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  mesh(forms.body, glaze.base)
  mesh(forms.branches[0], white ? glaze.milk : glaze.pine)
  mesh(forms.branches[1], white ? glaze.vanilla : glaze.mint)
  mesh(forms.snow, glaze.vanilla)
  const foot = mesh(forms.ball, glaze.vanilla)
  foot.scale.set(.225,.036,.225)
  foot.position.y=.036
  for (const {red, pos, size} of forms.candy) {
    const ball = mesh(forms.ball, red ? glaze.red : glaze.gold)
    ball.scale.setScalar(size)
    ball.position.set(...pos)
  }
  const top = mesh(forms.star,glaze.caramel)
  top.rotation.set(.02,.42,-.07)
  top.position.y = .918
  const bounds = new THREE.Box3().setFromObject(g,true)
  const scale = 1 / (bounds.max.y-bounds.min.y)
  for(const item of g.children) {
    item.position.y -= bounds.min.y
    item.position.multiplyScalar(scale)
    item.scale.multiplyScalar(scale)
  }
  return g
}

export function pine(style='green') {
  const key = style === 'snow' ? 'snow' : 'green'
  cache[key] ??= assemble(key === 'snow')
  return cache[key].clone()
}
