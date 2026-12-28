// Runs in the Electron MAIN process. Needs: npm install systeminformation
const si = require('systeminformation')

// Reuse the last result until it is older than ttl, and never run the same probe twice at once
function cached(fn, ttl) {
  let value = null
  let time = 0
  let pending = null

  return () => {
    if (time && Date.now() - time < ttl) return Promise.resolve(value)
    if (!pending) {
      pending = fn()
        .then(v => { value = v })
        .catch(() => {}) // keep the previous value if a probe fails
        .then(() => {
          time = Date.now()
          pending = null
          return value
        })
    }
    return pending
  }
}

const probes = {
  // live
  load: cached(() => si.currentLoad(), 1000),
  mem: cached(() => si.mem(), 1000),
  net: cached(() => si.networkStats(), 1000),
  // slower changing
  speed: cached(() => si.cpuCurrentSpeed(), 5000),
  temp: cached(() => si.cpuTemperature(), 5000),
  gpu: cached(() => si.graphics(), 10000),
  procs: cached(() => si.processes(), 10000),
  disks: cached(() => si.fsSize(), 30000),
  battery: cached(() => si.battery(), 30000),
  // fixed
  cpu: cached(() => si.cpu(), Infinity),
  os: cached(() => si.osInfo(), Infinity)
}

// Slow probes are not awaited, so CPU and RAM never wait for them
const background = ['speed', 'temp', 'gpu', 'procs', 'disks', 'battery']
const latest = {}

async function getStats() {
  background.forEach(key => probes[key]().then(v => { latest[key] = v }))

  const [load, mem, net, cpu, os] = await Promise.all(
    ['load', 'mem', 'net', 'cpu', 'os'].map(key => probes[key]())
  )

  const seen = new Set()
  const disks = (latest.disks || [])
    .filter(d => {
      // skip pseudo file systems and macOS/Linux helper volumes
      if (!d.size || /^(tmpfs|devtmpfs|devfs|overlay|squashfs)$/i.test(d.type)) return false
      if (/^\/(snap|boot|System\/Volumes\/(?!Data))/.test(d.mount)) return false
      if (seen.has(d.mount)) return false
      seen.add(d.mount)
      return true
    })
    .map(d => ({
      mount: d.mount,
      type: d.type,
      size: d.size,
      used: d.used,
      free: d.available,
      pct: d.use
    }))

  const procs = [...(latest.procs?.list || [])]
    .filter(p => p.name !== 'System Idle Process')
    .sort((a, b) => b.memRss - a.memRss)
    .slice(0, 5)
    .map(p => ({ pid: p.pid, name: p.name, mem: p.memRss * 1024 }))

  return {
    cpu: cpu && {
      name: `${cpu.manufacturer} ${cpu.brand}`.trim(),
      physicalCores: cpu.physicalCores,
      threads: cpu.cores,
      usage: load?.currentLoad ?? null,
      perCore: (load?.cpus || []).map(c => c.load),
      speed: latest.speed?.avg || null,
      temp: latest.temp?.main > 0 ? latest.temp.main : null
    },
    memory: mem && {
      total: mem.total,
      used: mem.total - mem.available, // excludes reclaimable cache
      available: mem.available,
      swapTotal: mem.swaptotal,
      swapUsed: mem.swapused
    },
    disks,
    gpus: (latest.gpu?.controllers || []).map(g => ({
      name: g.model,
      vram: g.vram ? g.vram * 1024 ** 2 : null,
      usage: g.utilizationGpu ?? null,
      temp: g.temperatureGpu ?? null
    })),
    displays: (latest.gpu?.displays || []).map(d => ({
      width: d.currentResX || d.resolutionX,
      height: d.currentResY || d.resolutionY,
      hz: d.currentRefreshRate || null
    })),
    network: net?.[0] && {
      iface: net[0].iface,
      down: net[0].rx_sec,
      up: net[0].tx_sec
    },
    battery: latest.battery?.hasBattery
      ? {
          pct: latest.battery.percent,
          charging: latest.battery.isCharging,
          minutes: latest.battery.timeRemaining > 0 ? latest.battery.timeRemaining : null
        }
      : null,
    processes: procs,
    system: {
      os: os ? `${os.distro} ${os.release}` : null,
      arch: os?.arch,
      hostname: os?.hostname,
      uptime: si.time().uptime
    }
  }
}

function registerSystemStats(ipcMain) {
  // Do not start systeminformation's persistent PowerShell shell here. The
  // main process also runs its lightweight monitor, and sharing that shell
  // can leave requests pending in packaged Electron builds on Windows.
  ipcMain.handle('system:stats', getStats)
}

function releaseSystemStats() {
  // Probes use one-shot commands; there is no persistent shell to release.
}

module.exports = { registerSystemStats, releaseSystemStats, getStats }
