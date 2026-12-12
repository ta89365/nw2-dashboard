  // 主題切換：日出到日落是白天配色，其餘是夜間配色。用休士頓座標在本機算（NOAA 近似式），不連網。
  // 網址加 ?theme=day 或 ?theme=night 可以強制（測試、預覽用）。
  function nw2Night(now, forced) {
    if (forced === 'day' || forced === 'night') return forced === 'night';
    const LAT = 29.76, LON = -95.37, rad = Math.PI / 180;
    const solar = new Date(now.getTime() + LON * 240000);
    const midnight = Date.UTC(solar.getUTCFullYear(), solar.getUTCMonth(), solar.getUTCDate());
    const g = 2 * Math.PI / 365 * Math.round((midnight - Date.UTC(solar.getUTCFullYear(), 0, 1)) / 864e5);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
      - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
      + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const half = 4 * Math.acos(Math.cos(90.833 * rad) / (Math.cos(LAT * rad) * Math.cos(decl))
      - Math.tan(LAT * rad) * Math.tan(decl)) / rad;
    const noon = 720 - 4 * LON - eq, minute = (now.getTime() - midnight) / 60000;
    return minute < noon - half || minute >= noon + half;
  }
  (() => {
    const forced = new URLSearchParams(location.search).get('theme');
    const apply = () => {
      const root = document.documentElement;
      const theme = nw2Night(new Date(), forced) ? 'night' : 'day';
      if (root.dataset.theme === theme) return;
      root.dataset.theme = theme;
      document.dispatchEvent(new CustomEvent('nw2-theme', { detail: theme }));
    };
    apply();
    setInterval(apply, 60000);
    document.addEventListener('visibilitychange', apply);
  })();
