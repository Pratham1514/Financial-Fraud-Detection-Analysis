export function formatINRCompact(val) {
  const n = Number(val || 0)
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`
  if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

export function formatINR(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function aggregateCube(cubeData, filters) {
  const { monthIdx, channelIdx, merchantIdx, cityIdx } = filters
  let tx = 0, fraud = 0, vol = 0, fAmt = 0, pAmt = 0
  let nightTx = 0, nightF = 0, intlTx = 0, intlF = 0, ndTx = 0, ndF = 0

  const monthMap = new Map()
  const chMap = new Map()
  const mrMap = new Map()
  const ctMap = new Map()
  const matrixMap = new Map()

  const { cube, months, channels, merchants, cities } = cubeData

  for (let i = 0; i < cube.length; i++) {
    const row = cube[i]
    const [ym, ch, mr, ct, rTx, rF, rVol, rFAmt, rPAmt, rNTx, rNF, rITx, rIF, rDTx, rDF] = row
    if (monthIdx !== -1 && ym !== monthIdx) continue
    if (channelIdx !== -1 && ch !== channelIdx) continue
    if (merchantIdx !== -1 && mr !== merchantIdx) continue
    if (cityIdx !== -1 && ct !== cityIdx) continue

    tx += rTx; fraud += rF; vol += rVol; fAmt += rFAmt; pAmt += rPAmt
    nightTx += rNTx; nightF += rNF; intlTx += rITx; intlF += rIF; ndTx += rDTx; ndF += rDF

    let mRec = monthMap.get(ym)
    if (!mRec) { mRec = { idx: ym, label: months[ym].slice(2), full: months[ym], tx: 0, fraud: 0, fAmt: 0, pAmt: 0 }; monthMap.set(ym, mRec) }
    mRec.tx += rTx; mRec.fraud += rF; mRec.fAmt += rFAmt; mRec.pAmt += rPAmt

    let cRec = chMap.get(ch)
    if (!cRec) { cRec = { idx: ch, name: channels[ch], tx: 0, fraud: 0, vol: 0, fAmt: 0, pAmt: 0 }; chMap.set(ch, cRec) }
    cRec.tx += rTx; cRec.fraud += rF; cRec.vol += rVol; cRec.fAmt += rFAmt; cRec.pAmt += rPAmt

    let mrRec = mrMap.get(mr)
    if (!mrRec) { mrRec = { idx: mr, name: merchants[mr], tx: 0, fraud: 0, fAmt: 0 }; mrMap.set(mr, mrRec) }
    mrRec.tx += rTx; mrRec.fraud += rF; mrRec.fAmt += rFAmt

    let ctRec = ctMap.get(ct)
    if (!ctRec) { ctRec = { idx: ct, name: cities[ct].name, lat: cities[ct].lat, lon: cities[ct].lon, tx: 0, fraud: 0, fAmt: 0, pAmt: 0 }; ctMap.set(ct, ctRec) }
    ctRec.tx += rTx; ctRec.fraud += rF; ctRec.fAmt += rFAmt; ctRec.pAmt += rPAmt

    const mk = `${mr}|${ch}`
    let mat = matrixMap.get(mk)
    if (!mat) { mat = { tx: 0, fraud: 0 }; matrixMap.set(mk, mat) }
    mat.tx += rTx; mat.fraud += rF
  }

  const byMonth = Array.from(monthMap.values())
    .sort((a, b) => a.idx - b.idx)
    .map((m) => ({ ...m, rate: m.tx ? Number(((m.fraud / m.tx) * 100).toFixed(2)) : 0 }))

  const byChannel = Array.from(chMap.values())
    .map((c) => ({ ...c, rate: c.tx ? Number(((c.fraud / c.tx) * 100).toFixed(2)) : 0 }))
    .sort((a, b) => b.fAmt - a.fAmt)

  const byMerchant = Array.from(mrMap.values())
    .map((m) => ({ ...m, rate: m.tx ? Number(((m.fraud / m.tx) * 100).toFixed(2)) : 0 }))
    .sort((a, b) => b.rate - a.rate)

  const byCity = Array.from(ctMap.values())
    .map((c) => ({ ...c, rate: c.tx ? Number(((c.fraud / c.tx) * 100).toFixed(2)) : 0 }))
    .sort((a, b) => b.fAmt - a.fAmt)

  return {
    kpis: {
      tx, fraud, vol, fAmt, pAmt,
      missedAmt: Math.max(0, fAmt - pAmt),
      rate: tx ? (fraud / tx) * 100 : 0,
      blockedPct: fAmt ? (pAmt / fAmt) * 100 : 0,
      nightRate: nightTx ? (nightF / nightTx) * 100 : 0,
      intlRate: intlTx ? (intlF / intlTx) * 100 : 0,
      ndRate: ndTx ? (ndF / ndTx) * 100 : 0,
    },
    byMonth,
    byChannel,
    byMerchant,
    byCity,
    matrixMap,
  }
}
