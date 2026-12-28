// Keep all maps in the trail's local metre coordinates, including at the
// transition between the regular grid and the extra rock-garden triangles.
export const varying = /* glsl */ `
  // Lane fraction, bank, embedded stone height, root height.
  varying vec4 vTrail;
  // Firmness, bank distance, root offset or granite edge height, elevation.
  varying vec4 vGround;
  // Horizontal position in metres, upward facing and side facing bias.
  varying vec4 vCut;
`

// Compare the same three rays at the ground and about 2.5 m closer
// to the sun in its 95 m shadow volume. Only the more distant casters
// get a wide penumbra. Keep both patterns fixed in the sun's texel grid.
export const groundShadows = /* glsl */ `
  float canopyShade = 0.;
  #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
    float coreVisibility(sampler2DShadow depth, vec3 p, vec2 radius) {
      return (texture(depth, p + vec3(radius * vec2(.91,.42), 0.)) +
              texture(depth, p + vec3(radius * vec2(-.82,.57), 0.)) +
              texture(depth, p + vec3(radius * vec2(-.09,-.99), 0.))) / 3.;
    }
    float groundShadow(sampler2DShadow depth, vec2 size, float strength,
                       float bias, float radius, vec4 coord) {
      vec3 p = coord.xyz / coord.w;
      if (any(lessThan(p, vec3(0.))) || any(greaterThan(p, vec3(1.)))) return 1.;
      vec2 r = radius / size;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        const float signZ = -1.;
      #else
        const float signZ = 1.;
      #endif
      p.z += signZ * bias;
      float nearSun = coreVisibility(depth, p, .54 * r);
      p.z -= signZ * .026;
      float highSun = coreVisibility(depth, p, .54 * r);
      // Interleave the outer samples with the core. Small openings
      // between branches stay bright even on a steep bank.
      float canopy = mix(highSun, coreVisibility(depth, p, -1.56 * r), .40);
      float local = highSun - nearSun;
      canopyShade = strength * (1. - canopy);
      return mix(1., canopy * (1. - local), strength);
    }
  #else
    #define groundShadow getShadow
  #endif
`

export const surfaces = /* glsl */ `
  uniform sampler2D gravelMap, gravelNormal, pineMap;
  uniform sampler2D graniteMap, graniteNormal, weatherMap, fragmentMap;

  // Skip the other projections on broad faces. Gradients come from the
  // unblended coordinates so filtering stays local through a corner.
  void cutPlane(vec2 point, vec2 dx, vec2 dy, float weight,
                inout vec3 stone, inout vec4 stain, inout vec2 relief) {
    if (weight > 0.) {
      stone += weight * textureGrad(graniteMap, point * .29, dx * .29, dy * .29).rgb;
      stain += weight * (textureGrad(weatherMap, point * .081, dx * .081, dy * .081) - .5);
      vec2 bump = textureGrad(graniteNormal, point * .29, dx * .29, dy * .29).rg * 2. - 1.;
      // Accumulate height changes along the two pixel axes. Transform
      // back into the trail tangent frame once, after all projections.
      relief += weight * vec2(dot(dx, bump), dot(dy, bump));
    }
  }

  // Inclined fractures intersect the steeper splits across rounded edges.
  vec2 cutJoints(vec3 point) {
    return vec2(dot(point, vec3(.54, -.11, -.42)), dot(point, vec3(-.235, .37, .164)));
  }

  // Signed cross-section of a rut. The wheel pushes fines to one side.
  // Round the floor and fade both banks before they go subpixel.
  vec2 rut(float x, float radius, float push) {
    float w = fwidth(x);
    float side = clamp(x / radius, -1., 1.);
    float bed = 1. - smoothstep(.17 * radius, radius + .5 * w, abs(x));
    float lip = 1. - smoothstep(0., .83 * radius + .5 * w, abs(abs(x) - 1.17 * radius));
    lip *= .74 + .52 * push * side;
    return vec2(.34 * bed - .15 * lip, side * (.24 * lip - .66 * bed))
      * (1. - smoothstep(.012, .064, w));
  }
`

export const finish = /* glsl */ `
  vec2 p = vMapUv;
  vec2 uv = vec2(vGround.y, p.y);
  vec4 broad = texture2D(weatherMap, p / 19.73) - .5;
  vec4 small = texture2D(weatherMap, uv / 4.81) - .5;
  float patches = broad.b * .31 + small.b * .28 + small.a * .11;
  float edge = abs(vTrail.x) + patches;
  float line = p.x - 2.51 * vTrail.y - .24 * sin(.38 * p.y) - .29 * broad.g;
  vec4 wear = texture2D(weatherMap, vec2(.48 * line + .17 * broad.r, .061 * p.y + .023 * small.r)) - .5;
  vec4 brushed = texture2D(weatherMap, vec2(1.49 * line + .27 * broad.r + .34 * small.g,
    .075 * p.y + .019 * small.g)) - .5;

  // At the top of a berm, a small change in horizontal distance can
  // cover a long stretch of wall. Let the wear follow the sweep of
  // the tires. Keep broader patches for the litter beyond the rim.
  float bankWear = smoothstep(.02, .66, vGround.x) * (1. - smoothstep(1., 1.29, abs(vTrail.x)));
  // In the gaps between loaded passes, allow rough patches to creep
  // back across the worn rim and disperse down the slope.
  float spill = smoothstep(-.21,.23, wear.r + .53 * small.g - .29 * broad.r);
  float sweep = mix(.30, .97, spill) * patches + .067 * brushed.r + .063 * wear.b + .059 * small.a;
  float margin = smoothstep(.63, 1.07, abs(vTrail.x) + mix(patches, sweep, bankWear));
  float hardpack = max(0., vGround.x) * (1. - margin);
  float loose = max(margin, max(0., -vGround.x));

  // Short overlapping scuffs across a broad bed of compacted dust.
  float lane = line + .21 * sin(.19 * p.y) + .26 * broad.r;
  float fringe = abs(lane) + patches + .32 * wear.r + .22 * small.g + .16 * small.a;
  float polished = 1. - smoothstep(.12, 1.19, fringe);
  float wash = max(hardpack * (.84 + .15 * polished), polished * (1. - loose));
  float scuff = wear.b - .47 * wear.r + .53 * wear.a;
  // A more recent wheel pass survives in pieces between loose stones.
  float radius = .042 + .014 * small.g + .016 * small.a + .021 * broad.g + .013 * wear.r;
  float fresh = lane + .046 * small.r + .018 * small.b;
  float imprint = smoothstep(-.32, .12, broad.r + .56 * small.r + .35 * small.a - .23 * scuff);
  vec2 cut = rut(fresh, radius, vTrail.y + .66 * small.g) * imprint;
  // A 36 cm radius wheel leaves 64 staggered pairs of centre blocks.
  // Resolve them only in the near, soft parts of the most recent pass.
  float tread = 28.3 * (p.y + .08 * broad.g + .016 * small.r);
  float spacing = fwidth(tread) + 7. * fwidth(fresh);
  float pickup = smoothstep(-.32,.13,.10 + small.b - .44 * small.a + .36 * wear.g);
  float bite = imprint * pickup * (1. - smoothstep(.18,.54,spacing)) *
    (1. - smoothstep(.012,.033,abs(fresh))) * (1. - .64 * hardpack);
  float block = fract(tread + abs(fresh) * 9.) - .5;
  vec2 stamp = vec2(smoothstep(.13, .38, abs(block)) - .51,
                    block * (1. - smoothstep(.26,.49,abs(block))));
  // An older line wanders across the fresh pass. Its imprint is lost
  // wherever loose chips spill into the worn surface.
  float old = line + .18 + .39 * sin(.45 * p.y + 1.4) + .53 * broad.r - .063 * small.g;
  float imprintOld = smoothstep(-.27,.19,broad.b - .43 * small.a - .33 * wear.g);
  cut += .93 * rut(old, .049 + .033 * small.r + .025 * imprintOld, vTrail.y) * imprintOld;
  // The rear tire skips between impacts. Its deeper scuffs fan out
  // across more of the bank where it sweeps up a ridge of loose soil.
  float skid = line - .23 - .27 * vTrail.y + .35 * sin(.36 * p.y) + .26 * broad.b + .09 * small.g;
  float streak = smoothstep(-.24,.15,.63 * small.r - .35 * small.a - broad.g + .38 * wear.g);
  float skidWidth = .057 + .078 * streak + .046 * wear.r;
  cut += .93 * rut(skid, skidWidth, vTrail.y) * streak;
  cut *= 1. - loose;

  // Slow, small offsets break up repeated rows of chips without
  // pulling the texture across the arc of a bank.
  vec2 sandUv = (uv + .54 * broad.rg + .057 * small.rg) / 2.93;
  vec2 gravelUv = (uv - .49 * broad.gr + .092 * small.gr) / 3.33;
  vec3 dust = texture2D(map, sandUv).rgb;
  vec3 chips = texture2D(gravelMap, gravelUv).rgb;
  vec2 grit = texture2D(normalMap, sandUv).rg * 2. - 1.;
  vec2 shale = texture2D(gravelNormal, gravelUv).rg * 2. - 1.;
  // Protruding grains survive at the edge of a tire pass. Let the same
  // stones break through the pine litter farther up the shoulder.
  float grain = (chips.r - .15) * 1.95 + (length(shale) - .18) * .42;
  // Accumulate chips where traffic sweeps them off the firm soil.
  float drift = 4. * wash * (1. - wash);
  // Keep the packed line continuous under loose gravel. Its crest catches
  // narrow fans of displaced chips between successive arcing wheel passes.
  float pockets = 2.05 * patches + .35 * small.g + .26 * small.a;
  float fans = mix(.62, 2.14, spill) * patches + .25 * small.g + .27 * small.a
    + .35 * brushed.b + .25 * wear.g + .12 * spill + .18 * broad.r;
  float scatter = .26 + loose * .74 + mix(pockets, fans, bankWear) - wash * .43
    + drift * (.12 + .36 * scuff);
  float thrown = smoothstep(.04, .29, -.86 * cut.x + .07 * streak + .31 * small.a + .24 * wear.b);
  float pebbles = smoothstep(.06, .68, scatter + grain * (1. + .29 * bankWear) + thrown * drift * (.18 + .19 * bankWear));
  float duff = smoothstep(.98, 1.42, edge - .39 * grain + .10 * small.g);
  // Slipped material breaks up the deeper tracks as the bank rolls over.
  float spillDepth = smoothstep(-.06,.21, .57 * broad.g - .27 * wear.b + .63 * small.a);
  cut *= (1. - pebbles) * (1.06 - .52 * bankWear * spillDepth);
  vec3 fines = dust * mix(vec3(1.07,1.04,1.0), vec3(1.38,1.47,1.50), wash);
  fines += wash * vec3(.044,.035,.028) + hardpack * vec3(.053,.036,.023);
  float polish = wash * (1. - pebbles);
  vec3 gravel = chips * (vec3(1.20,.96,.86) + vec3(.13,.20,.27) * smoothstep(.02,.29,grain));
  // Dust lodged in the gaps catches light. Rough pebble crowns still
  // show through, keeping the mineral texture legible in direct sun.
  float silt = bankWear * drift * (1. - smoothstep(-.08, .26, grain));
  gravel += silt * vec3(.023,.017,.009);
  // Cool veins of newly exposed rock break the broad warm highlight.
  float mineral = smoothstep(-.16,.16,.85 * broad.g + .41 * wear.g + .77 * small.r - .44 * grain);
  vec3 mineralColor = mix(vec3(1.04,.99,.94), vec3(.732,.807,.889), mineral);
  fines *= mix(vec3(1.), mineralColor, bankWear);
  vec3 soil = mix(fines, gravel, pebbles);
  // Repeated arcing passes buff the hard face and stipple the inside
  // with loose grains. Keep the longest arcs visible through the shade.
  float drag = smoothstep(.01,.40,.73 * brushed.b + .42 * brushed.a - .25 * small.g + .35 * wear.r);
  soil *= 1. + polish * (.28 * brushed.b - .33 * drag + .038 + bankWear * (.26 * brushed.g - .12 * drag + .17 * broad.b - .049));
  soil *= max(.28, 1. + .96 * patches + .22 * broad.r + .15 * small.r
    + .93 * scuff * polish + .88 * (dust.g - .16) * (1. - pebbles) - 1.39 * cut.x
    - .12 * thrown * wash + .48 * stamp.x * polish * bite);
  vec2 surfaceSlope = mix(grit * (1.1 - .62 * wash + .19 * hardpack), shale * 1.53, pebbles);
  surfaceSlope.x += .33 * hardpack * brushed.a + 1.68 * cut.y;
  surfaceSlope.y += .37 * cut.y * wear.g - 1.2 * stamp.y * polish * bite;
  float surfaceRoughness = roughness - polish * (.148 + .195 * drag) + .046 * small.b;

  // Gravel collects in fans on the edge of the fast line. Narrow
  // streaks of undisturbed dirt interrupt the spilled material.
  vec4 stone = texture2D(fragmentMap, (uv + .29 * broad.gr) / 3.55);
  float spray = smoothstep(-.035,.23,.23 * drift + .19 * loose + .34 * small.a
    + .48 * small.g - .31 * wear.r - .31 * polish - .73 * duff + .09 * broad.r);
  float chipExtent = smoothstep(.1, .58, .57 * small.b + .65 * broad.r - .38 * small.r + .28);
  float amount = spray * (1. - duff) * (.48 + .34 * chipExtent + .18 * thrown);
  vec3 chip = mix(gravel, vec3(.30,.242,.176), .41);
  chip *= 1. + .75 * small.b + .27 * grain;
  soil = mix(soil, chip, amount * stone.a);
  surfaceRoughness -= .14 * stone.a * amount;
  soil *= 1. - amount * (1. - stone.b);
  surfaceSlope = surfaceSlope * (1. - .81 * amount * stone.a) + (stone.rg - 128./255.) * (3.54 * amount);

  vec2 px = dFdx(p), py = dFdy(p);
  mat2 gradient = mat2(py.y, -py.x, -px.y, px.x) / max(.000001, abs(px.x*py.y - py.x*px.y));
  vec2 rise = vec2(dFdx(vTrail.z), dFdy(vTrail.z));
  vec2 elevation = vec2(dFdx(vGround.w), dFdy(vGround.w));
  // The thumbprint of a trunk or stone is clearest in a coarser level
  // of the contact map. Collect broken litter in the sheltered pockets
  // around its edges. Keep the grain of the mineral soil between them.
  vec2 pineUv = (uv + .49 * broad.gr + .079 * small.rg) / 3.05;
  vec2 pineDx = dFdx(pineUv), pineDy = dFdy(pineUv);
  float contact = texture2D(aoMap, vAoMapUv).r;
  if (duff > .0) {
    vec3 litter = textureGrad(pineMap, pineUv, pineDx, pineDy).rgb;
    float level = log2(float(textureSize(aoMap, 0).x) * (.83 / 28.));
    float shelter = 1. - textureLod(aoMap, vAoMapUv, level).r;
    // Damp shelves support low mats in the pockets between grains.
    // Break each patch into clumps at the scale of the planted grasses.
    vec4 tufts = textureGrad(weatherMap, pineUv * 1.39, pineDx * 1.39, pineDy * 1.39) - .5;
    float shelf = smoothstep(.52,.93,vCut.z);
    float bed = smoothstep(-.05,.35,shelter + .26 * small.r - .41 * broad.r + .21 * small.a - .10 * grain);
    float damp = .65 * broad.b + .28 * small.r + .43 * shelter - .15 * (1. - shelf);
    float growth = damp + .72 * tufts.b + .16 * tufts.a - .42 * grain;
    float grove = smoothstep(1.12, 1.88, edge) * shelf;
    float moss = smoothstep(.07,.365,growth + grove * .154);

    // Keep the pale upper needles dry even over green ground. Where the
    // needles thin out, expose the same gravel as the bank just below.
    float strand = litter.g - .215;
    float straw = smoothstep(.013,.14,strand - .15 * tufts.g);
    float cover = smoothstep(.015,.49,.21 + patches + .30 * small.g + .84 * strand
      - .85 * grain + .23 * bed - .54 * tufts.g - .14 * (1. - shelf));
    vec3 shade = mix(vec3(.253,.207,.164), vec3(.226,.339,.164), moss * (1. - .72 * straw));
    vec3 pine = mix(chips * vec3(.73,.64,.56), litter * shade, cover);
    vec3 velvet = vec3(.048,.083,.024) * (.78 + .62 * tufts.b + 1.6 * litter.g + .35 * small.a);
    pine = mix(pine, velvet, .77 * moss * grove * (1. - .81 * straw));
    float depth = max(.34, 1. + 1.12 * patches + .30 * small.a + .28 * broad.g
      + .56 * tufts.b + .45 * strand + .24 * straw);
    // Temper bright fragments where the litter meets a stem or stone.
    pine *= depth * mix(1.10, .63, bed) * mix(.71, 1., contact);
    soil = mix(soil, pine, duff);
    surfaceSlope *= 1. - .35 * duff * cover;
  }

  // Use the actual grade for coverage. The flat ground at the lip and
  // foot of the cut shares vertices with the near-vertical wall.
  vec3 wall = vec3(vCut.x, vGround.w, vCut.y);
  vec3 wx = dFdx(wall), wy = dFdy(wall);
  vec2 grade = abs(gradient * elevation);
  float cliff = max(smoothstep(2.55, 4.1, grade.y), duff * smoothstep(1.07,2.1, length(grade)));
  cliff = max(cliff, smoothstep(14., 31., abs(p.x)) * smoothstep(-.4, .22, broad.b));
  if (cliff > .0) {
    // Blend smoothly with the hill. At sharp folds the shared vertex
    // normal can point nearly along the face, collapsing its projection.
    vec3 face = abs(normalize(cross(wx, wy)));
    vec2 bias = vec2(face.y, face.x - face.z);
    vec2 facing = mix(vCut.zw, bias, smoothstep(vec2(.14), vec2(.35), abs(bias - vCut.zw)));
    float side = smoothstep(-.39, .39, facing.y);
    float top = smoothstep(.50, .80, facing.x);
    vec3 ledge = vec3(0.);
    vec4 seams = vec4(0.);
    vec2 relief = vec2(0.);
    cutPlane(wall.xy, wx.xy, wy.xy, (1. - top) * (1. - side), ledge, seams, relief);
    cutPlane(wall.zy, wx.zy, wy.zy, (1. - top) * side, ledge, seams, relief);
    cutPlane(wall.xz, wx.xz, wy.xz, top, ledge, seams, relief);

    // The weathered veins wander, taper and vanish under packed fines.
    vec2 jx = cutJoints(wx), jy = cutJoints(wy);
    vec2 span = max(vec2(.009), 1.25 * (abs(jx) + abs(jy)));
    vec2 warp = .51 * seams.rg + .16 * abs(seams.gr) + vec2(.15,-.11) * seams.b + .027 * seams.a;
    vec2 joint = fract(cutJoints(wall) + warp) - .5;
    vec2 extent = smoothstep(vec2(-.045,.01), vec2(.25,.29),
      .51 * seams.gr + .46 * seams.aa - vec2(.79,.62) * seams.b);
    vec2 width = vec2(.005,.004) + .006 * extent;
    vec2 split = extent * clamp((width + .5 * span - abs(joint)) / span,
      vec2(0.), min(vec2(1.), 2. * width / span));
    vec2 bevel = extent * clamp(joint / (width + span), -1., 1.)
      * (1. - smoothstep(width, width + .048, abs(joint)))
      * (1. - smoothstep(vec2(.026), vec2(.095), span));
    relief -= .56 * vec2(dot(jx, bevel), dot(jy, bevel));
    vec2 rockSlope = clamp(gradient * relief, -.92, .92);
    float crack = max(split.x, split.y);
    float stain = smoothstep(.02, .36, .54 * seams.g - seams.b + .33 * seams.a + .37 * crack);
    ledge *= mix(vec3(.76,.83,.91), vec3(.75,.65,.58), stain);
    ledge *= .91 + seams.b + .3 * seams.a - .37 * crack;
    soil = mix(soil, max(ledge,vec3(.023)), cliff);
    surfaceSlope = mix(surfaceSlope, rockSlope, cliff);
  }

  // The crest rises out of packed dirt. Worn wood shows at the top,
  // with narrow splits in the remaining bark along its flanks.
  float h = vTrail.w;
  float axis = vGround.z + .20 * small.g + .12 * broad.r + .04 * small.b;
  vec2 grainUv = vec2(p.x * .59, axis * 2.41 + .13 * broad.b);
  vec2 gx = dFdx(grainUv), gy = dFdy(grainUv);
  vec2 crossRoot = vec2(dFdx(vGround.z), dFdy(vGround.z));
  if (h > .001) {
    vec4 fibres = textureGrad(weatherMap, grainUv, gx, gy) - .5;
    float swell = .93 + .44 * small.r - .32 * broad.g + .19 * fibres.r;
    float width = max(.024, (.031 + 1.62 * h + .075 * small.b) * swell);
    float fork = axis - .12 + .36 * small.r - .19 * p.x - .21 * broad.g;
    float tip = .36 + .23 * small.g;
    float filterWidth = min(1., 1.75 * length(crossRoot) / width);
    vec2 limbs = vec2(axis, fork / tip) / width;
    float blendWidth = .31 + filterWidth;
    float join = smoothstep(-blendWidth, blendWidth, abs(limbs.x) - abs(limbs.y));
    float span = mix(limbs.x, limbs.y, join);
    float wood = 1. - min(abs(limbs.x), abs(limbs.y)) + .26 * fibres.b;
    // A discontinuous layer of fines leaves the root partially buried,
    // with exposed bark tapering out between grains instead of a dark outline.
    float scoured = h + .078 * small.r + .075 * patches - .042 * grain - .039 * small.a;
    float facet = wood + .46 * fibres.a - .69 * grain + .25 * small.a;
    float uncovered = smoothstep(.009,.043,scoured) * smoothstep(-.28 - filterWidth,.17 + filterWidth,facet);
    float polishWood = smoothstep(.22,1.03,wood + .94 * fibres.g + .81 * patches - .74 * small.g - .52 * grain);
    polishWood = mix(polishWood, .39, filterWidth * .72);
    float split = (1. - smoothstep(.008,.065,abs(fibres.b + .11 * fibres.a))) * (1. - filterWidth);
    vec3 bark = mix(vec3(.087,.039,.020),vec3(.38,.23,.12),polishWood);
    bark *= max(.31, 1. + 1.61 * fibres.b + .88 * fibres.a + .94 * (dust.g - .16) - .44 * split);
    float flank = smoothstep(-1.3,-.07,facet) * smoothstep(.004,.037,scoured);
    soil *= 1. - flank * (.46 + .25 * small.a);
    soil = mix(soil, bark, uncovered);
    vec2 across = clamp(gradient * crossRoot, -.72, 1.);
    vec2 barkSlope = across * (.89 * span + .78 * fibres.a + .45 * fibres.b) * (1. - filterWidth);
    surfaceSlope = mix(surfaceSlope, barkSlope + .24 * shale, uncovered);
    surfaceRoughness -= .24 * uncovered * polishWood * (1. - filterWidth);
  }

  // Two sets of joints dip into the stone. A planar cut turns as it
  // crosses the shoulder of a slab. Measure it before wrapping the phase.
  vec2 phase = mat2(.45,.83,1.05,-.34) * p + vec2(.63,-.51) * vTrail.z
    + .51 * broad.rg + vec2(.34,-.31) * small.rg
    + vec2(.28,-.23) * abs(small.gr) + .036 * small.a;
  vec2 footprint = max(fwidth(phase),vec2(.012));
  if (vTrail.z > .001) {
    // Reconstruct the slope in metres to distinguish the exposed flanks
    // from the scoured tops, independent of viewing angle and distance.
    vec2 slope = gradient * rise;
    float face = smoothstep(.16, .52, length(slope));
    float height = vTrail.z * (1. + .58 * patches + .34 * small.a);
    float lip = smoothstep(.002,.014,vGround.z);
    float pocket = smoothstep(.002,.017,-vGround.z);
    vec2 rockUv = p / 1.68;
    vec3 granite = textureGrad(graniteMap, rockUv, px / 1.68, py / 1.68).rgb;
    vec2 rockSlope = textureGrad(graniteNormal, rockUv, px / 1.68, py / 1.68).rg * 2. - 1.;
    float cap = smoothstep(.014,.084,height);
    // Cross joints stop at the main split and resume farther along it.
    // Taper their ends over at least a pixel to hide the phase discontinuity.
    vec2 joint = fract(phase + vec2(0., .29 * floor(phase.x + .5))) - .5;
    vec2 seam = smoothstep(vec2(-.27,-.17),vec2(.09,.22),
      vec2(small.g,-small.b) + .33 * broad.gr + .32 * small.a + .16 * pocket);
    seam *= smoothstep(vec2(-.14),vec2(.19),vec2(small.r,-small.g) + .18 * small.a + .17);
    seam.y *= smoothstep(.0,.032 + footprint.x,abs(joint.x)) * (1. - smoothstep(.12,.4,footprint.x));
    vec2 width = vec2(.006,.004) + vec2(.013,.009) * seam + .009 * pocket;
    // Integrate the crevice over a pixel. The opposing bevels merge at distance.
    vec2 split = seam * clamp((width + .5 * footprint - abs(joint)) / footprint,
      vec2(0.), min(vec2(1.), 2. * width / footprint));
    vec2 bevel = seam * clamp(joint / (width + footprint),-1.,1.)
      * (1. - smoothstep(width, width + .033, abs(joint)))
      * (1. - smoothstep(vec2(.018),vec2(.065),footprint));
    // The scan has a slight diagonal bias. Centre it before adding the
    // bevels so the polished flats stay parallel to the physical caps.
    rockSlope = (rockSlope + .065) * 1.82 + .12 * small.rg;
    rockSlope -= vec2(.35,.81) * bevel.x + vec2(.74,-.30) * bevel.y;
    float rind = smoothstep(-.08,.26,small.b + .45 * small.a + .36 * broad.g);
    granite *= mix(vec3(1.22,1.34,1.46),vec3(1.76,1.71,1.56),rind);
    // Keep the shadow of a step. Reserve the deepest occlusion for
    // concave joins rather than outlining the entire foot of the slab.
    float crack = max(split.x,split.y);
    float shade = .47 + .70 * cap + patches + .43 * small.a + .36 * lip;
    granite *= max(.16,shade - .44 * face - .42 * pocket) * (1. - .61 * crack);

    // Patches of crushed granite mix with soil on the low side of a
    // joint. The same grains interrupt the normal and the exposed edge.
    float burial = smoothstep(-.16,.36,small.g - .52 * broad.r + .85 * grain + .40 * small.a);
    float foot = smoothstep(.001,.010,vTrail.z);
    float exposed = foot * smoothstep(.002,.018,height + .013 * small.b - .019 * grain - .017 * burial);
    // The ground stamps also locate loose chips. Dust collects around
    // their feet, even when the chip is above the buried edge.
    float residue = (1. - contact) * smoothstep(-.31,.13,grain + .19 * small.a);
    float powder = burial * (.39 * (1. - cap) + .25 * pocket + .14 * crack) + .31 * residue;
    float bare = exposed * max(0., 1. - powder);
    float gritMask = smoothstep(-.12,.25,grain + .38 * small.a);
    vec3 deposit = mix(soil,chips * vec3(1.38,1.26,1.12),burial * (.18 + .67 * gritMask));
    // The floor of a concave step holds occluded fines. Keep the toe of
    // a convex shelf clean enough to read through the moving canopy shade.
    float occlusion = .14 + .36 * face + .30 * pocket + .14 * residue;
    deposit *= max(.26, 1. - occlusion - .16 * (1. - cap));
    soil = mix(mix(soil,deposit,foot),granite,bare);
    surfaceSlope = mix(surfaceSlope, rockSlope, bare);
    surfaceRoughness -= .19 * bare * cap;
  }
  // Also darken the contact under sunlit stones and tree bases. Standard
  // material AO alone only affects the ambient part of the lighting.
  diffuseColor.rgb *= soil * (.47 + .53 * contact);
`
