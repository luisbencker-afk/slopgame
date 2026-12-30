// Wasser: Pfützen. Bausteine: elemente-bild.js
G.FX_EL.push(A => {
  const see = A.boden(`float r = length(q); vec2 p = W.xz; float rand = 1. - smoothstep(.72, .86, r + (fbm(p * 1.3 + P.y) - .47) * .55); if (rand < .01) discard; float a = fbm(p * 2.6 + vec2(uT * .35, uT * .2)), b = fbm(p * 2.6 + vec2(.13, 0.) + vec2(uT * .35, uT * .2)), c = fbm(p * 2.6 + vec2(0., .13) + vec2(uT * .35, uT * .2)); vec3 n = normalize(vec3((a - b) * 5., 1., (a - c) * 5.)), v = normalize(cameraPosition - W); float f = pow(1. - max(0., dot(n, v)), 3.); vec3 l = reflect(-v, n);
      float gl = pow(max(0., dot(l, normalize(vec3(-.45, .75, .4)))), 60.); vec3 h = mix(vec3(.012, .03, .036), vec3(.16, .23, .27), clamp(f * 1.6 + .08, 0., 1.)) + gl * vec3(1.3, 1.2, 1.); float saum = smoothstep(.0, .5, rand) * (1. - smoothstep(.5, 1., rand)); float d = rand * .86 * P.x; gl_FragColor = fertig((h + saum * vec3(.05, .06, .06)) * d, d);`, { max: 12, order: 2, lift: .05 });
  return { flaeche: { pfuetze(b, k) { see.put(b, b.x, b.z, b.r * 1.15, [k, A.nr(b)]); } }, stoss: {} };
});
