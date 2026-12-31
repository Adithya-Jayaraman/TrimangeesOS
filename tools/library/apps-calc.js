// Calculator apps for the TrimangeesStore library
const C = (id, name, icon, cat, c1, c2, desc, spec) => ({ id, name, icon, cat, c1, c2, desc, kind: 'calc', spec });
const f = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
const magnus = (T, RH) => { const a = 17.62, b = 243.12, g = Math.log(RH / 100) + a * T / (b + T); return b * g / (a - g); };
module.exports = [
  C('dewpoint', 'Dew Point Calculator', '💧', 'Weather tools', '#3d9bff', '#2bd4c9', 'Find the dew point from temperature and humidity', {
    inputs: [{ id: 'T', label: 'Air temperature', unit: '°C', value: 28 }, { id: 'RH', label: 'Relative humidity', unit: '%', value: 70, min: 1, max: 100 }],
    calc: v => { const a = 17.62, b = 243.12, g = Math.log(v.RH / 100) + a * v.T / (b + v.T), td = b * g / (a - g); return { out: [['Dew point', (Math.round(td * 10) / 10), '°C'], ['Spread (T − Td)', Math.round((v.T - td) * 10) / 10, '°C']], note: td >= 24 ? 'Very muggy and oppressive — great fuel for storms.' : td >= 20 ? 'Humid and sticky.' : td >= 13 ? 'Comfortable.' : 'Dry air.' }; },
    about: 'Uses the Magnus formula. The dew point is the temperature the air must cool to for its water vapour to condense into droplets — dew, fog or cloud.' }),
  C('cloudbase', 'Cloud Base Finder', '☁️', 'Clouds', '#8cc2ff', '#5d7bff', 'How high will the cumulus clouds form?', {
    inputs: [{ id: 'T', label: 'Temperature at the ground', unit: '°C', value: 30 }, { id: 'Td', label: 'Dew point', unit: '°C', value: 20 }, { id: 'elev', label: 'Ground height above sea level', unit: 'm', value: 920 }],
    calc: v => { const base = Math.max(0, (v.T - v.Td) * 125); return { out: [['Cloud base above you', Math.round(base), 'm'], ['Cloud base above sea level', Math.round(base + v.elev), 'm'], ['In feet above you', Math.round(base * 3.281), 'ft']], note: base < 500 ? 'Low bases — expect low, ragged cloud or fog.' : base > 2500 ? 'High bases — clouds form well above you; storms may have strong outflow winds.' : 'Typical fair-weather cumulus base.' }; },
    about: 'Rising air cools about 10 °C per km while the dew point drops about 2 °C per km, so they meet roughly 125 m higher for every 1 °C of spread. Whitefield is about 920 m above sea level.' }),
  C('heatindex', 'Heat Index', '🥵', 'Weather tools', '#ff8a3d', '#e0344d', 'How hot it really feels', {
    inputs: [{ id: 'T', label: 'Temperature', unit: '°C', value: 34 }, { id: 'R', label: 'Humidity', unit: '%', value: 60 }],
    calc: v => { const T = v.T * 9 / 5 + 32, R = v.R; let H = .5 * (T + 61 + (T - 68) * 1.2 + R * .094);
      if (H >= 80) H = -42.379 + 2.04901523 * T + 10.14333127 * R - .22475541 * T * R - .00683783 * T * T - .05481717 * R * R + .00122874 * T * T * R + .00085282 * T * R * R - .00000199 * T * T * R * R;
      const c = (H - 32) * 5 / 9; return { out: [['Feels like', Math.round(c * 10) / 10, '°C']], note: c >= 54 ? '⛔ Extreme danger' : c >= 41 ? '🔴 Danger — heat illness is likely with long exposure.' : c >= 32 ? '🟠 Extreme caution — drink water and rest in shade.' : c >= 27 ? '🟡 Caution — tiring with activity.' : '🟢 No heat stress.' }; },
    about: 'The US National Weather Service heat index (Rothfusz regression). Humid air makes sweat evaporate slowly, so you feel hotter.' }),
  C('windchill', 'Wind Chill', '🥶', 'Wind', '#8cc2ff', '#3d6bd8', 'How cold the wind makes it feel', {
    inputs: [{ id: 'T', label: 'Temperature', unit: '°C', value: 5 }, { id: 'V', label: 'Wind speed', unit: 'km/h', value: 30 }],
    calc: v => { if (v.T > 10 || v.V <= 4.8) return { out: [['Feels like', v.T, '°C']], note: 'Wind chill only applies at 10 °C or colder with wind over 4.8 km/h.' }; const W = 13.12 + .6215 * v.T - 11.37 * v.V ** .16 + .3965 * v.T * v.V ** .16; return { out: [['Feels like', Math.round(W * 10) / 10, '°C']], note: W <= -28 ? 'Frostbite possible within 30 minutes on bare skin.' : 'Wrap up against the wind.' }; },
    about: 'The wind chill formula used in Canada and the USA since 2001.' }),
  C('flashbang', 'Lightning Distance', '⚡', 'Lightning', '#ffd23d', '#ff8a3d', 'Count from flash to thunder', {
    inputs: [{ id: 's', label: 'Seconds from flash to thunder', unit: 's', value: 9, min: 0 }],
    calc: v => { const km = v.s * .343; return { out: [['Distance', Math.round(km * 10) / 10, 'km'], ['In miles', Math.round(v.s / 4.7 * 10) / 10, 'mi']], note: v.s <= 30 ? '⚠️ Within about 10 km — close enough to be struck. Go indoors and wait 30 minutes after the last thunder.' : 'Still far, but storms can move fast. Keep counting.' }; },
    about: 'Light arrives almost instantly but sound travels about 343 metres per second, so every 3 seconds is about 1 km.' }),
  C('humidity', 'Humidity from Dew Point', '🌫️', 'Weather tools', '#2bd4c9', '#3d9bff', 'Relative humidity from temperature and dew point', {
    inputs: [{ id: 'T', label: 'Temperature', unit: '°C', value: 30 }, { id: 'Td', label: 'Dew point', unit: '°C', value: 22 }],
    calc: v => { const a = 17.62, b = 243.12; const rh = 100 * Math.exp(a * v.Td / (b + v.Td)) / Math.exp(a * v.T / (b + v.T)); return { out: [['Relative humidity', Math.round(Math.min(100, rh)), '%']] }; },
    about: 'Relative humidity compares how much water vapour the air holds with how much it could hold at that temperature.' }),
  C('pressureconv', 'Pressure Converter', '🧭', 'Weather tools', '#9b6bff', '#5d7bff', 'hPa, inches of mercury, mmHg, kPa', {
    inputs: [{ id: 'p', label: 'Pressure', value: 1013.25 }, { id: 'u', label: 'Unit', value: 'hPa', options: ['hPa', 'inHg', 'mmHg', 'kPa', 'atm'] }],
    calc: v => { const toH = { hPa: 1, inHg: 33.8639, mmHg: 1.33322, kPa: 10, atm: 1013.25 }; const h = v.p * toH[v.u]; return { out: [['hPa (millibars)', Math.round(h * 100) / 100], ['inHg', Math.round(h / 33.8639 * 1000) / 1000], ['mmHg', Math.round(h / 1.33322 * 10) / 10], ['kPa', Math.round(h / 10 * 100) / 100], ['atm', Math.round(h / 1013.25 * 10000) / 10000]], note: h < 990 ? 'Low pressure — unsettled, stormy weather is common.' : h > 1025 ? 'High pressure — usually settled and clear.' : 'Near average sea-level pressure.' }; } }),
  C('tempconv', 'Temperature Converter', '🌡️', 'Weather tools', '#ff5f6d', '#ffb36b', '°C, °F and kelvin', {
    inputs: [{ id: 't', label: 'Temperature', value: 25 }, { id: 'u', label: 'Unit', value: 'C', options: [['C', '°C'], ['F', '°F'], ['K', 'kelvin']] }],
    calc: v => { const c = v.u === 'C' ? v.t : v.u === 'F' ? (v.t - 32) * 5 / 9 : v.t - 273.15; return { out: [['Celsius', Math.round(c * 100) / 100, '°C'], ['Fahrenheit', Math.round((c * 9 / 5 + 32) * 100) / 100, '°F'], ['Kelvin', Math.round((c + 273.15) * 100) / 100, 'K']] }; } }),
  C('windconv', 'Wind Speed Converter', '🌬️', 'Wind', '#2bd4c9', '#36c98e', 'km/h, m/s, mph, knots and Beaufort', {
    inputs: [{ id: 'v', label: 'Wind speed', value: 40 }, { id: 'u', label: 'Unit', value: 'kmh', options: [['kmh', 'km/h'], ['ms', 'm/s'], ['mph', 'mph'], ['kt', 'knots']] }],
    calc: v => { const ms = v.v * { kmh: 1 / 3.6, ms: 1, mph: .44704, kt: .514444 }[v.u]; const B = Math.min(12, Math.round((ms / .836) ** (2 / 3))); return { out: [['km/h', Math.round(ms * 3.6 * 10) / 10], ['m/s', Math.round(ms * 10) / 10], ['mph', Math.round(ms / .44704 * 10) / 10], ['knots', Math.round(ms / .514444 * 10) / 10], ['Beaufort force', B]] }; } }),
  C('rainconv', 'Rainfall Converter', '🌧️', 'Rain & snow', '#3d9bff', '#5d7bff', 'Millimetres, inches and litres', {
    inputs: [{ id: 'mm', label: 'Rainfall', unit: 'mm', value: 25 }],
    calc: v => ({ out: [['Inches', Math.round(v.mm / 25.4 * 100) / 100, 'in'], ['Litres per square metre', v.mm, 'L'], ['Litres on a football field', Math.round(v.mm * 7140).toLocaleString(), 'L']], note: '1 mm of rain = 1 litre of water on every square metre.' }) }),
  C('altpressure', 'Pressure at Altitude', '🏔️', 'Weather tools', '#5d7bff', '#9b6bff', 'Air pressure on mountains and planes', {
    inputs: [{ id: 'h', label: 'Height above sea level', unit: 'm', value: 920 }],
    calc: v => { const p = 1013.25 * (1 - 2.25577e-5 * v.h) ** 5.25588; return { out: [['Pressure', Math.round(p * 10) / 10, 'hPa'], ['Air left above you', Math.round(p / 1013.25 * 100), '%']], note: v.h > 8000 ? 'The "death zone": too little oxygen to survive long without bottled oxygen.' : v.h > 3000 ? 'Thin air — altitude sickness becomes possible.' : '' }; },
    about: 'Standard atmosphere barometric formula. Weather stations convert their pressure to sea level so maps can be compared.' }),
  C('lapserate', 'Temperature at Height', '📉', 'Weather tools', '#3d6bd8', '#8cc2ff', 'How much colder it gets as you go up', {
    inputs: [{ id: 'T', label: 'Ground temperature', unit: '°C', value: 30 }, { id: 'h', label: 'Height to go up', unit: 'm', value: 3000 }, { id: 'r', label: 'Air type', value: 6.5, options: [[9.8, 'Dry rising air (9.8 °C/km)'], [6.5, 'Average atmosphere (6.5 °C/km)'], [5, 'Saturated rising air (~5 °C/km)']] }],
    calc: v => { const t = v.T - v.r * v.h / 1000; return { out: [['Temperature up there', Math.round(t * 10) / 10, '°C']], note: t <= 0 ? '❄️ Below freezing — clouds here can hold ice and supercooled water.' : '' }; } }),
  C('stormarrival', 'Storm Arrival Time', '⏱️', 'Storms', '#ff8a3d', '#9b6bff', 'When will the storm reach you?', {
    inputs: [{ id: 'd', label: 'Distance to the storm', unit: 'km', value: 30 }, { id: 's', label: 'Storm speed', unit: 'km/h', value: 40 }],
    calc: v => { const m = v.d / v.s * 60; const at = new Date(Date.now() + m * 60000); return { out: [['Arrives in', Math.round(m), 'min'], ['Around', at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })]], note: m < 30 ? 'Get indoors well before it arrives — lightning can strike 10+ km ahead of the rain.' : '' }; } }),
  C('hailenergy', 'Hailstone Impact', '🧊', 'Rain & snow', '#bfe6ff', '#5d7bff', 'Weight, speed and energy of a hailstone', {
    inputs: [{ id: 'D', label: 'Hailstone diameter', unit: 'cm', value: 4 }],
    calc: v => { const vol = 4 / 3 * Math.PI * (v.D / 2) ** 3, m = .9 * vol, sp = 9 * Math.sqrt(v.D), e = .5 * (m / 1000) * sp * sp; const like = v.D < 1 ? 'a pea' : v.D < 2 ? 'a marble' : v.D < 3.2 ? 'a coin-sized stone' : v.D < 4.5 ? 'a golf ball' : v.D < 7 ? 'a tennis ball' : v.D < 10 ? 'a cricket ball' : 'a grapefruit';
      return { out: [['About the size of', like], ['Weight', Math.round(m * 10) / 10, 'g'], ['Falling speed', Math.round(sp * 3.6), 'km/h'], ['Impact energy', Math.round(e * 10) / 10, 'J']], note: v.D >= 2.5 ? 'Large hail (2.5 cm+) dents cars and breaks windows — stay indoors away from glass.' : '' }; },
    about: 'Uses ice density 0.9 g/cm³ and the common estimate that a hailstone falls at about 9 × √(diameter in cm) metres per second.' }),
  C('rainharvest', 'Rainwater Harvest', '🪣', 'Rain & snow', '#36c98e', '#3d9bff', 'How much water your roof can collect', {
    inputs: [{ id: 'a', label: 'Roof area', unit: 'm²', value: 100 }, { id: 'mm', label: 'Rainfall', unit: 'mm', value: 970 }, { id: 'e', label: 'Collection efficiency', unit: '%', value: 80 }],
    calc: v => { const L = v.a * v.mm * v.e / 100; return { out: [['Water collected', Math.round(L).toLocaleString(), 'L'], ['Buckets (15 L)', Math.round(L / 15).toLocaleString()]], note: 'Bengaluru gets roughly 900–1000 mm of rain in a typical year.' }; } }),
  C('snowratio', 'Snow to Water', '❄️', 'Rain & snow', '#e6f3ff', '#8cc2ff', 'How much water is in snow?', {
    inputs: [{ id: 's', label: 'Snow depth', unit: 'cm', value: 20 }, { id: 'r', label: 'Snow type', value: 10, options: [[5, 'Wet, heavy snow (5:1)'], [10, 'Average snow (10:1)'], [20, 'Dry powder (20:1)']] }],
    calc: v => ({ out: [['Melted water', Math.round(v.s * 10 / v.r * 10) / 10, 'mm']] }) }),
  C('horizon', 'Horizon Distance', '🔭', 'Sky & optics', '#ffb36b', '#3d9bff', 'How far can you see — and how far away is that storm?', {
    inputs: [{ id: 'h', label: 'Your eye height', unit: 'm', value: 30 }, { id: 't', label: 'Height of the far object (e.g. storm top)', unit: 'm', value: 12000 }],
    calc: v => ({ out: [['Your horizon', Math.round(3.57 * Math.sqrt(v.h) * 10) / 10, 'km'], ['You can see its top from up to', Math.round(3.57 * (Math.sqrt(v.h) + Math.sqrt(v.t))), 'km']], note: 'A 12 km storm top can be seen over 400 km away from a tall building — that is why distant anvils glow at sunset.' }) }),
  C('cloudheight', 'Cloud Height by Angle', '📐', 'Clouds', '#8cc2ff', '#9b6bff', 'Measure a cloud with an angle and a distance', {
    inputs: [{ id: 'd', label: 'Distance to the point under the cloud', unit: 'km', value: 5 }, { id: 'a', label: 'Angle up to the cloud base', unit: '°', value: 20 }],
    calc: v => { const h = v.d * Math.tan(v.a * Math.PI / 180) * 1000; return { out: [['Cloud base height', Math.round(h), 'm']], note: h < 2000 ? 'Low cloud (stratus, stratocumulus, cumulus).' : h < 6000 ? 'Middle cloud (alto-) range.' : 'High cloud (cirrus) range.' }; } }),
  C('abshumidity', 'Absolute Humidity', '💦', 'Weather tools', '#2bd4c9', '#5d7bff', 'Grams of water in each cubic metre of air', {
    inputs: [{ id: 'T', label: 'Temperature', unit: '°C', value: 30 }, { id: 'RH', label: 'Relative humidity', unit: '%', value: 70 }],
    calc: v => { const ah = 6.112 * Math.exp(17.67 * v.T / (v.T + 243.5)) * v.RH * 2.1674 / (273.15 + v.T); return { out: [['Water in the air', Math.round(ah * 10) / 10, 'g/m³'], ['In a 4×4×3 m room', Math.round(ah * 48), 'g']] }; } }),
  C('densityalt', 'Density Altitude', '✈️', 'Weather tools', '#5d7bff', '#2bd4c9', 'How "high" the air feels to an aircraft', {
    inputs: [{ id: 'pa', label: 'Pressure altitude', unit: 'ft', value: 3000 }, { id: 't', label: 'Outside air temperature', unit: '°C', value: 32 }],
    calc: v => { const isa = 15 - 2 * v.pa / 1000, da = v.pa + 120 * (v.t - isa); return { out: [['Density altitude', Math.round(da), 'ft'], ['Standard temperature there', Math.round(isa * 10) / 10, '°C']], note: 'Hot air is thin: planes need longer runways and climb more slowly.' }; } }),
  C('sunangle', 'Noon Sun Angle', '☀️', 'Sky & optics', '#ffd23d', '#ff8a3d', 'How high the sun gets at midday', {
    inputs: [{ id: 'lat', label: 'Latitude', unit: '°', value: 12.97 }, { id: 'n', label: 'Day of the year', value: () => Math.ceil((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5) }],
    calc: v => { const dec = 23.44 * Math.sin((360 / 365) * (284 + v.n) * Math.PI / 180); const el = 90 - Math.abs(v.lat - dec); return { out: [['Sun height at noon', Math.round(el * 10) / 10, '°'], ['Sun declination', Math.round(dec * 10) / 10, '°']], note: el > 85 ? 'The sun is almost straight overhead — "zero shadow day" is close!' : '' }; } }),
  C('daylength', 'Day Length', '🌅', 'Sky & optics', '#ff8a3d', '#9b6bff', 'Hours of daylight anywhere on Earth', {
    inputs: [{ id: 'lat', label: 'Latitude', unit: '°', value: 12.97 }, { id: 'n', label: 'Day of the year', value: () => Math.ceil((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5) }],
    calc: v => { const dec = 23.44 * Math.sin((360 / 365) * (284 + v.n) * Math.PI / 180) * Math.PI / 180, phi = v.lat * Math.PI / 180; const c = -Math.tan(phi) * Math.tan(dec); if (c <= -1) return { out: [['Daylight', 24, 'h']], note: 'Midnight sun!' }; if (c >= 1) return { out: [['Daylight', 0, 'h']], note: 'Polar night.' }; const hrs = 2 * Math.acos(c) * 180 / Math.PI / 15; return { out: [['Daylight', Math.floor(hrs) + ' h ' + Math.round((hrs % 1) * 60) + ' min']] }; } }),
  C('updraft', 'Updraft Speed from CAPE', '🚀', 'Storms', '#9b6bff', '#e0344d', 'How strong could a storm\'s updraft be?', {
    inputs: [{ id: 'cape', label: 'CAPE (storm energy)', unit: 'J/kg', value: 2500 }],
    calc: v => { const w = Math.sqrt(2 * v.cape); return { out: [['Most possible updraft', Math.round(w), 'm/s'], ['Realistic updraft (about half)', Math.round(w / 2), 'm/s'], ['That is about', Math.round(w / 2 * 3.6), 'km/h']], note: v.cape > 2500 ? 'Very unstable — big hail and severe storms possible if storms form.' : v.cape > 1000 ? 'Moderately unstable — thunderstorms possible.' : 'Weak instability.' }; },
    about: 'CAPE is the energy a rising air parcel can gain. Turning all of it into motion gives w = √(2 × CAPE); real storms lose much of it to mixing and the weight of water.' }),
  C('beaufort', 'Beaufort Scale Finder', '🚩', 'Wind', '#36c98e', '#2bd4c9', 'What the wind looks like at each force', {
    inputs: [{ id: 'v', label: 'Wind speed', unit: 'km/h', value: 45 }],
    calc: v => { const T = [[1, 'Calm', 'Smoke rises straight up'], [5, 'Light air', 'Smoke drifts'], [11, 'Light breeze', 'Leaves rustle, you feel wind on your face'], [19, 'Gentle breeze', 'Leaves and twigs move, flags flap'], [28, 'Moderate breeze', 'Dust and paper blow, small branches move'], [38, 'Fresh breeze', 'Small trees sway'], [49, 'Strong breeze', 'Big branches move, umbrellas hard to use'], [61, 'Near gale', 'Whole trees move, hard to walk into the wind'], [74, 'Gale', 'Twigs break off trees'], [88, 'Strong gale', 'Slight damage to buildings, tiles blown off'], [102, 'Storm', 'Trees uprooted, a lot of damage'], [117, 'Violent storm', 'Widespread damage'], [1e9, 'Hurricane force', 'Devastation']];
      const i = T.findIndex(r => v.v < r[0]); return { out: [['Force', i], ['Name', T[i][1]]], note: '👀 ' + T[i][2] }; } }),
  C('efscale', 'Tornado EF Scale', '🌪️', 'Wind', '#8b96b0', '#e0344d', 'Rate a tornado from its wind speed', {
    inputs: [{ id: 'v', label: '3-second gust', unit: 'km/h', value: 200 }],
    calc: v => { const T = [[105, '—', 'Below tornado damage range'], [138, 'EF0', 'Light damage: shingles and branches'], [178, 'EF1', 'Moderate: roofs peeled, mobile homes overturned'], [218, 'EF2', 'Considerable: roofs torn off, large trees snapped'], [267, 'EF3', 'Severe: walls of strong houses collapse'], [322, 'EF4', 'Devastating: well-built houses levelled'], [1e9, 'EF5', 'Incredible: strong buildings swept away']];
      const r = T.find(r => v.v < r[0]); return { out: [['Rating', r[1]]], note: r[2] }; },
    about: 'The Enhanced Fujita scale. In real life tornadoes are rated from the damage they leave, then the matching wind speed is estimated.' }),
  C('cyclonescale', 'Cyclone Category', '🌀', 'Storms', '#3d9bff', '#9b6bff', 'India (IMD) and Saffir-Simpson categories', {
    inputs: [{ id: 'v', label: 'Sustained wind', unit: 'km/h', value: 150 }],
    calc: v => { const imd = [[31, 'Low pressure area'], [50, 'Depression'], [62, 'Deep Depression'], [89, 'Cyclonic Storm'], [118, 'Severe Cyclonic Storm'], [166, 'Very Severe Cyclonic Storm'], [221, 'Extremely Severe Cyclonic Storm'], [1e9, 'Super Cyclonic Storm']].find(r => v.v < r[0])[1];
      const ss = [[119, 'Not a hurricane'], [154, 'Category 1'], [178, 'Category 2'], [209, 'Category 3'], [252, 'Category 4'], [1e9, 'Category 5']].find(r => v.v < r[0])[1];
      return { out: [['India Meteorological Department', imd], ['Saffir-Simpson (Atlantic)', ss]], note: 'IMD uses 3-minute average winds; the Saffir-Simpson scale uses 1-minute winds, so the same storm can read a little differently.' }; } }),
  C('rainclass', 'Rainfall Intensity', '☔', 'Rain & snow', '#5d7bff', '#2bd4c9', 'Is it light, heavy or extremely heavy?', {
    inputs: [{ id: 'd', label: 'Rain in 24 hours', unit: 'mm', value: 70 }, { id: 'h', label: 'Rain in the heaviest hour', unit: 'mm', value: 12 }],
    calc: v => { const day = [[.1, 'No rain'], [2.5, 'Very light'], [15.6, 'Light'], [64.5, 'Moderate'], [115.6, 'Heavy'], [204.5, 'Very heavy'], [1e9, 'Extremely heavy']].find(r => v.d < r[0])[1]; const hr = [[2.5, 'Light'], [7.6, 'Moderate'], [50, 'Heavy'], [1e9, 'Violent']].find(r => v.h < r[0])[1];
      return { out: [['Daily (IMD category)', day], ['Hourly rate', hr]], note: v.h >= 100 ? 'More than 100 mm in an hour over a small area is often called a cloudburst.' : '' }; } })
];
