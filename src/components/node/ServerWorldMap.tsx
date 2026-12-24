import { useState, useMemo } from "react";
import type { HomeNodeSummary } from "@/services/wsStore";
import worldMapSvg from "./world-map.svg";
import { codeMaps, countryCodeMapping } from "./code-maps";

export interface ServerWorldMapProps {
  nodes: HomeNodeSummary[];
  nameByUuid?: Map<string, string>;
  className?: string;
}

type LabelPosition = "top" | "bottom" | "left" | "right";

interface MapLocation {
  key: string;
  name: string;
  x: number;
  y: number;
  pos: LabelPosition;
  servers: { node: HomeNodeSummary; displayName: string }[];
  onlineCount: number;
}

interface PlacedLocation extends MapLocation {
  labelX: number;
  labelY: number;
  boxW: number;
  boxH: number;
}

interface CityRule {
  phrases: string[];
  codes?: string[];
  code: string;
  x: number;
  y: number;
  name: string;
  pos: LabelPosition;
}

// Precise dot coordinates mapped directly to world-map.svg (viewBox 0 0 201 97, canvas 1280x621)
const CITY_RULES: CityRule[] = [
  // West Coast & Central & East USA
  { phrases: ["oregon", "俄勒冈"], codes: ["pdx"], code: "PDX", x: 96, y: 173, name: "俄勒冈", pos: "top" },
  { phrases: ["san jose", "sanjose", "圣何塞"], codes: ["sjc"], code: "SJC", x: 96, y: 192, name: "圣何塞", pos: "left" },
  { phrases: ["los angeles", "洛杉矶"], codes: ["la", "lax"], code: "LAX", x: 102, y: 211, name: "洛杉矶", pos: "bottom" },
  { phrases: ["seattle", "西雅图"], codes: ["sea"], code: "SEA", x: 102, y: 160, name: "西雅图", pos: "top" },
  { phrases: ["las vegas", "拉斯维加斯"], codes: ["las"], code: "LAS", x: 112, y: 198, name: "拉斯维加斯", pos: "right" },
  { phrases: ["phoenix", "arizona", "凤凰城", "菲尼克斯", "亚利桑那"], codes: ["phx"], code: "PHX", x: 122, y: 213, name: "凤凰城", pos: "bottom" },
  { phrases: ["salt lake", "盐湖城"], codes: ["slc"], code: "SLC", x: 132, y: 186, name: "盐湖城", pos: "top" },
  { phrases: ["council bluffs", "iowa", "lowa", "爱荷华", "康瑟尔布拉夫斯", "omaha"], codes: ["oma"], code: "OMA", x: 178, y: 177, name: "爱荷华", pos: "top" },
  { phrases: ["chicago", "芝加哥"], codes: ["ord", "chi"], code: "ORD", x: 220, y: 175, name: "芝加哥", pos: "top" },
  { phrases: ["new york", "纽约"], codes: ["nyc", "jfk", "ewr"], code: "NYC", x: 280, y: 179, name: "纽约", pos: "right" },
  { phrases: ["ashburn", "virginia", "阿什本", "弗吉尼亚"], codes: ["iad", "ash"], code: "IAD", x: 265, y: 186, name: "阿什本", pos: "right" },
  { phrases: ["south carolina", "charleston", "moncks corner", "南卡罗来纳", "南卡"], codes: ["chs", "sc"], code: "CHS", x: 249, y: 212, name: "南卡罗来纳", pos: "right" },
  { phrases: ["atlanta", "亚特兰大"], codes: ["atl"], code: "ATL", x: 225, y: 205, name: "亚特兰大", pos: "bottom" },
  { phrases: ["miami", "迈阿密"], codes: ["mia"], code: "MIA", x: 237, y: 249, name: "迈阿密", pos: "bottom" },
  { phrases: ["dallas", "达拉斯"], codes: ["dfw"], code: "DFW", x: 172, y: 211, name: "达拉斯", pos: "bottom" },
  { phrases: ["honolulu", "hawaii", "檀香山", "夏威夷"], codes: ["hnl"], code: "HNL", x: 28, y: 270, name: "檀香山", pos: "bottom" },

  // Canada & Latin America
  { phrases: ["vancouver", "温哥华"], codes: ["yvr"], code: "YVR", x: 104, y: 152, name: "温哥华", pos: "top" },
  { phrases: ["toronto", "多伦多"], codes: ["yyz"], code: "YYZ", x: 267, y: 161, name: "多伦多", pos: "top" },
  { phrases: ["mexico", "墨西哥"], codes: ["mex"], code: "MEX", x: 158, y: 280, name: "墨西哥城", pos: "bottom" },
  { phrases: ["santiago", "chile", "圣地亚哥", "智利"], codes: ["scq", "scl"], code: "SCQ", x: 289, y: 513, name: "圣地亚哥", pos: "bottom" },
  { phrases: ["sao paulo", "saopaulo", "são paulo", "圣保罗", "brazil", "brasil", "巴西"], codes: ["gru"], code: "GRU", x: 395, y: 461, name: "圣保罗", pos: "bottom" },

  // Europe
  { phrases: ["dublin", "ireland", "都柏林", "爱尔兰"], codes: ["dub", "ie"], code: "DUB", x: 548, y: 122, name: "都柏林", pos: "left" },
  { phrases: ["london", "伦敦"], codes: ["lon", "lhr", "uk", "gb"], code: "LON", x: 571, y: 127, name: "伦敦", pos: "left" },
  { phrases: ["amsterdam", "阿姆斯特丹", "netherlands", "荷兰"], codes: ["ams", "nl"], code: "AMS", x: 595, y: 125, name: "阿姆斯特丹", pos: "top" },
  { phrases: ["paris", "巴黎"], codes: ["cdg", "par", "fr"], code: "CDG", x: 579, y: 145, name: "巴黎", pos: "left" },
  { phrases: ["luxembourg", "卢森堡"], codes: ["lux", "lu"], code: "LUX", x: 591, y: 140, name: "卢森堡", pos: "bottom" },
  { phrases: ["frankfurt", "法兰克福", "euserv"], codes: ["fra"], code: "FRA", x: 603, y: 137, name: "法兰克福", pos: "right" },
  { phrases: ["nürnberg", "nurnberg", "nuremberg", "纽伦堡", "netcup"], codes: ["nue"], code: "NUE", x: 610, y: 142, name: "纽伦堡", pos: "bottom" },
  { phrases: ["berlin", "柏林"], codes: ["ber"], code: "BER", x: 620, y: 130, name: "柏林", pos: "right" },
  { phrases: ["zurich", "zürich", "geneva", "switzerland", "苏黎世", "瑞士"], codes: ["zrh", "gva", "ch"], code: "ZRH", x: 598, y: 150, name: "苏黎世", pos: "bottom" },
  { phrases: ["turin", "torino", "都灵"], codes: ["trn"], code: "TRN", x: 596, y: 155, name: "都灵", pos: "bottom" },
  { phrases: ["milan", "italy", "米兰", "意大利"], codes: ["mxp", "it"], code: "MXP", x: 604, y: 153, name: "米兰", pos: "bottom" },
  { phrases: ["madrid", "spain", "马德里", "西班牙"], codes: ["mad", "es"], code: "MAD", x: 554, y: 180, name: "马德里", pos: "left" },
  { phrases: ["oslo", "norway", "奥斯陆", "挪威"], codes: ["osl", "no"], code: "OSL", x: 616, y: 93, name: "奥斯陆", pos: "top" },
  { phrases: ["stockholm", "sweden", "斯德哥尔摩", "瑞典"], codes: ["arn", "se"], code: "ARN", x: 638, y: 96, name: "斯德哥尔摩", pos: "top" },
  { phrases: ["helsinki", "finland", "赫尔辛基", "芬兰"], codes: ["hel", "fi"], code: "HEL", x: 662, y: 92, name: "赫尔辛基", pos: "top" },
  { phrases: ["warsaw", "poland", "华沙", "波兰"], codes: ["waw", "pl"], code: "WAW", x: 649, y: 123, name: "华沙", pos: "right" },
  { phrases: ["vilnius", "lithuania", "维尔纽斯", "立陶宛"], codes: ["vno", "lt"], code: "VNO", x: 658, y: 111, name: "维尔纽斯", pos: "right" },
  { phrases: ["bucharest", "romania", "布加勒斯特", "罗马尼亚"], codes: ["otp", "ro"], code: "OTP", x: 673, y: 160, name: "布加勒斯特", pos: "right" },
  { phrases: ["sofia", "bulgaria", "索菲亚", "保加利亚"], codes: ["sof", "bg"], code: "SOF", x: 663, y: 167, name: "索菲亚", pos: "bottom" },
  { phrases: ["novosibirsk", "新西伯利亚", "siberia", "西伯利亚"], codes: ["ovb", "nsk"], code: "OVB", x: 907, y: 132, name: "新西伯利亚", pos: "top" },
  { phrases: ["moscow", "russia", "莫斯科", "俄罗斯"], codes: ["svo", "mow", "ru"], code: "SVO", x: 704, y: 115, name: "莫斯科", pos: "right" },
  { phrases: ["istanbul", "turkey", "伊斯坦布尔", "土耳其"], codes: ["ist", "tr"], code: "IST", x: 676, y: 176, name: "伊斯坦布尔", pos: "bottom" },

  // Middle East & Africa
  { phrases: ["dubai", "uae", "迪拜", "阿联酋"], codes: ["dxb", "ae"], code: "DXB", x: 830, y: 252, name: "迪拜", pos: "bottom" },
  { phrases: ["casablanca", "卡萨布兰卡"], codes: ["cmn", "cas"], code: "CMN", x: 542, y: 214, name: "卡萨布兰卡", pos: "left" },
  { phrases: ["rabat", "拉巴特"], codes: ["rba"], code: "RBA", x: 545, y: 212, name: "拉巴特", pos: "bottom" },
  { phrases: ["johannesburg", "south africa", "约翰内斯堡", "南非"], codes: ["jnb", "za"], code: "JNB", x: 694, y: 480, name: "约翰内斯堡", pos: "bottom" },

  // Asia & Oceania
  { phrases: ["mumbai", "孟买"], codes: ["bom"], code: "BOM", x: 874, y: 284, name: "孟买", pos: "bottom" },
  { phrases: ["new delhi", "delhi", "新德里", "德里"], codes: ["del"], code: "DEL", x: 886, y: 246, name: "新德里", pos: "top" },
  { phrases: ["tokyo", "东京"], codes: ["tyo", "nrt", "hnd"], code: "TYO", x: 1102, y: 205, name: "东京", pos: "right" },
  { phrases: ["osaka", "大阪"], codes: ["osa", "kix"], code: "OSA", x: 1092, y: 214, name: "大阪", pos: "left" },
  { phrases: ["hongkong", "hong kong", "香港", "hytron"], codes: ["hk", "hkg"], code: "HKG", x: 1025, y: 262, name: "香港", pos: "right" },
  { phrases: ["macau", "macao", "澳门"], codes: ["mfm", "mo"], code: "MFM", x: 1020, y: 264, name: "澳门", pos: "left" },
  { phrases: ["taiwan", "taipei", "台湾", "台北"], codes: ["tpe", "tw"], code: "TPE", x: 1045, y: 252, name: "台北", pos: "right" },
  { phrases: ["manila", "philippines", "马尼拉", "菲律宾"], codes: ["mnl", "ph"], code: "MNL", x: 1048, y: 295, name: "马尼拉", pos: "right" },
  { phrases: ["singapore", "新加坡"], codes: ["sin", "sg", "sgp"], code: "SIN", x: 1000, y: 346, name: "新加坡", pos: "bottom" },
  { phrases: ["kuala lumpur", "malaysia", "吉隆坡", "马来西亚"], codes: ["kul", "my"], code: "KUL", x: 990, y: 340, name: "吉隆坡", pos: "left" },
  { phrases: ["jakarta", "indonesia", "雅加达", "印尼"], codes: ["cgk", "id"], code: "CGK", x: 1018, y: 382, name: "雅加达", pos: "bottom" },
  { phrases: ["bangkok", "thailand", "曼谷", "泰国"], codes: ["bkk", "th"], code: "BKK", x: 985, y: 296, name: "曼谷", pos: "left" },
  { phrases: ["hanoi", "河内"], codes: ["han"], code: "HAN", x: 998, y: 274, name: "河内", pos: "left" },
  { phrases: ["ho chi minh", "saigon", "胡志明", "西贡"], codes: ["sgn"], code: "SGN", x: 1015, y: 314, name: "胡志明市", pos: "right" },
  { phrases: ["chuncheon", "ap-chuncheon", "春川"], codes: ["ccn"], code: "CCN", x: 1076, y: 196, name: "春川", pos: "top" },
  { phrases: ["seoul", "korea", "首尔", "韩国"], codes: ["sel", "icn", "kr"], code: "SEL", x: 1070, y: 198, name: "首尔", pos: "top" },
  { phrases: ["beijing", "北京"], codes: ["pek", "bjs"], code: "PEK", x: 1015, y: 178, name: "北京", pos: "top" },
  { phrases: ["shanghai", "上海"], codes: ["pvg", "sha"], code: "PVG", x: 1045, y: 225, name: "上海", pos: "right" },
  { phrases: ["sydney", "悉尼"], codes: ["syd"], code: "SYD", x: 1178, y: 506, name: "悉尼", pos: "bottom" },
  { phrases: ["melbourne", "墨尔本"], codes: ["mel"], code: "MEL", x: 1152, y: 520, name: "墨尔本", pos: "left" },
  { phrases: ["auckland", "new zealand", "奥克兰", "新西兰"], codes: ["akl", "nz"], code: "AKL", x: 1248, y: 518, name: "奥克兰", pos: "left" }
];

function hasWordCode(textLower: string, code: string): boolean {
  const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, "i").test(textLower);
}

function resolveServerLocation(
  node: HomeNodeSummary,
  displayName: string
): { code: string; name: string; x: number; y: number; pos: LabelPosition } {
  const nameLower = (displayName || "").toLowerCase();
  const regUpper = (node.region || "US").toUpperCase();

  // 1. Check city rules first (phrases via substring, short codes via word boundary)
  for (const rule of CITY_RULES) {
    const phraseHit = rule.phrases.some((p) => nameLower.includes(p));
    const codeHit = rule.codes ? rule.codes.some((c) => hasWordCode(nameLower, c)) : false;
    if (phraseHit || codeHit) {
      return { code: rule.code, name: rule.name, x: rule.x, y: rule.y, pos: rule.pos };
    }
  }

  // 2. Check codeMaps by region
  const code = countryCodeMapping[regUpper as keyof typeof countryCodeMapping] || regUpper;
  const mapped = (codeMaps as Record<string, { x?: number; y?: number; lon: number; lat: number; name: string }>)[code];

  if (mapped && mapped.x && mapped.y) {
    return {
      code,
      name: mapped.name || regUpper,
      x: mapped.x,
      y: mapped.y,
      pos: "bottom"
    };
  }

  if (mapped) {
    const x = Math.round(((mapped.lon + 180) / 360) * 1280);
    const y = Math.round(((90 - mapped.lat) / 180) * 621);
    return {
      code,
      name: mapped.name || regUpper,
      x,
      y,
      pos: "bottom"
    };
  }

  // 3. Fallback: keep unknown region distinct instead of merging into LAX
  return {
    code: regUpper || "UNKNOWN",
    name: regUpper || "未知",
    x: 102,
    y: 211,
    pos: "bottom"
  };
}

function estimateBadgeSize(label: string): { w: number; h: number } {
  let w = 22;
  for (const ch of label) {
    w += ch.charCodeAt(0) > 127 ? 13.5 : 7.8;
  }
  return { w: Math.ceil(w), h: 25 };
}

function boxesOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  pad = 6
): boolean {
  return (
    Math.abs(ax - bx) < (aw + bw) / 2 + pad &&
    Math.abs(ay - by) < (ah + bh) / 2 + pad
  );
}

function resolveLabelLayout(locs: MapLocation[]): PlacedLocation[] {
  const MAP_W = 1280;
  const MAP_H = 621;
  const HEADER_H = 44;
  const placed: PlacedLocation[] = [];

  // Process denser clusters / higher-y or default order deterministically
  const sorted = [...locs].sort((a, b) => a.x - b.x || a.y - b.y);

  for (const loc of sorted) {
    const labelText = loc.name;
    const { w, h } = estimateBadgeSize(labelText);

    const dirVector: Record<LabelPosition, [number, number]> = {
      top: [0, -1],
      bottom: [0, 1],
      left: [-1, 0],
      right: [1, 0]
    };
    const cardinalOrder: LabelPosition[] = [
      loc.pos,
      ...(["top", "right", "bottom", "left"] as LabelPosition[]).filter((p) => p !== loc.pos)
    ];

    const candidates: [number, number][] = [];
    // Tier 1: close cardinal positions with clear gap from the 18px yellow pulse ring
    for (const dir of cardinalOrder) {
      const [vx, vy] = dirVector[dir];
      const cx = loc.x + vx * (vx !== 0 ? w / 2 + 18 : 0);
      const cy = loc.y + vy * (vy !== 0 ? h / 2 + 18 : 0);
      candidates.push([cx, cy]);
    }
    // Tier 2+: extended radial 8-direction offsets to guarantee zero overlap with badges or yellow dots
    const diagDirs: [number, number][] = [
      [0, -1],
      [0.85, -0.7],
      [1, 0],
      [0.85, 0.7],
      [0, 1],
      [-0.85, 0.7],
      [-1, 0],
      [-0.85, -0.7]
    ];
    for (const dist of [38, 58, 80, 104, 130]) {
      for (const [vx, vy] of diagDirs) {
        const cx = loc.x + vx * (w / 2 + dist * 0.65);
        const cy = loc.y + vy * (h / 2 + dist * 0.55);
        candidates.push([cx, cy]);
      }
    }

    let chosenX = candidates[0][0];
    let chosenY = candidates[0][1];

    for (const [rawX, rawY] of candidates) {
      const cx = Math.max(w / 2 + 8, Math.min(MAP_W - w / 2 - 8, rawX));
      const cy = Math.max(HEADER_H + h / 2, Math.min(MAP_H - h / 2 - 8, rawY));

      const hitsBadge = placed.some((p) => boxesOverlap(cx, cy, w, h, p.labelX, p.labelY, p.boxW, p.boxH, 6));
      const hitsDot = locs.some((other) => boxesOverlap(cx, cy, w, h, other.x, other.y, 22, 22, 6));

      if (!hitsBadge && !hitsDot) {
        chosenX = cx;
        chosenY = cy;
        break;
      }
    }

    placed.push({
      ...loc,
      labelX: chosenX,
      labelY: chosenY,
      boxW: w,
      boxH: h
    });
  }

  return placed;
}

export function ServerWorldMap({ nodes, nameByUuid, className = "" }: ServerWorldMapProps) {
  const [activeTooltipKey, setActiveTooltipKey] = useState<string | null>(null);

  // Group servers by location
  const locations = useMemo(() => {
    const map = new Map<string, MapLocation>();

    nodes.forEach((node) => {
      const displayName = nameByUuid?.get(node.uuid) || node.region || "";
      const loc = resolveServerLocation(node, displayName);
      const existing = map.get(loc.code);

      if (existing) {
        existing.servers.push({ node, displayName });
        if (node.online) existing.onlineCount += 1;
      } else {
        map.set(loc.code, {
          key: loc.code,
          name: loc.name,
          x: loc.x,
          y: loc.y,
          pos: loc.pos,
          servers: [{ node, displayName }],
          onlineCount: node.online ? 1 : 0
        });
      }
    });

    return resolveLabelLayout(Array.from(map.values()));
  }, [nodes, nameByUuid]);

  const totalOnline = useMemo(() => nodes.filter((n) => n.online).length, [nodes]);

  return (
    <div
      className={`server-world-map-card relative overflow-hidden select-none flex flex-col justify-between w-full h-full ${className}`}
      style={{
        background: "radial-gradient(circle at 50% 120%, rgba(14, 165, 233, 0.15) 0%, rgba(8, 15, 30, 0.98) 75%)",
        border: "1px solid rgba(255, 255, 255, 0.09)",
        boxShadow: "0 8px 32px -8px rgba(0, 0, 0, 0.75)"
      }}
      onClick={() => setActiveTooltipKey(null)}
    >
      {/* Top Header - Enclosing full width */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1 z-20 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#facc15] shadow-[0_0_8px_#facc15]" />
          <span className="text-[14px] font-bold text-white tracking-wide uppercase">
            全球节点分布 ({nodes.length}台)
          </span>
        </div>
        <div className="text-[12.5px] font-mono text-white/60">
          已覆盖 {locations.length} 个地区 · {totalOnline} 在线
        </div>
      </div>

      {/* Main Map Container:
          - Vertically fills the entire available height of the red box!
          - Horizontally maintains the natural 1280:621 aspect ratio without stretching!
          - Sides naturally leave space filled with card background!
      */}
      <div
        className="relative w-full flex-1 flex items-center justify-center p-3 overflow-hidden min-h-0"
      >
        <div
          className="relative max-w-full max-h-full"
          style={{
            aspectRatio: "1280 / 621",
            height: "100%",
            width: "auto"
          }}
        >
          {/* SVG Dotted Matrix World Map Background: Unstretched, natural aspect ratio */}
          <img
            src={worldMapSvg}
            alt="World Map"
            className="w-full h-full object-contain pointer-events-none opacity-85 select-none"
            style={{
              filter: "drop-shadow(0 0 1px rgba(255,255,255,0.15))"
            }}
          />

          {/* Leader lines for collision-avoided badges */}
          <svg
            viewBox="0 0 1280 621"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          >
            {locations.map((loc) => {
              const dist = Math.hypot(loc.labelX - loc.x, loc.labelY - loc.y);
              if (dist <= 28) return null;
              return (
                <line
                  key={`line-${loc.key}`}
                  x1={loc.x}
                  y1={loc.y}
                  x2={loc.labelX}
                  y2={loc.labelY}
                  stroke="rgba(250, 204, 21, 0.45)"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              );
            })}
          </svg>

          {/* Location Points & Badges: Bound strictly to 1280x621 proportions */}
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            {locations.map((loc) => {
              const leftPct = (loc.x / 1280) * 100;
              const topPct = (loc.y / 621) * 100;
              const labelLeftPct = (loc.labelX / 1280) * 100;
              const labelTopPct = (loc.labelY / 621) * 100;
              const isHovered = activeTooltipKey === loc.key;

              return (
                <div key={loc.key}>
                  <div
                    className="absolute group z-10 pointer-events-auto"
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: "translate(-50%, -50%)"
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveTooltipKey(isHovered ? null : loc.key);
                    }}
                    onMouseEnter={() => setActiveTooltipKey(loc.key)}
                    onMouseLeave={() => setActiveTooltipKey(null)}
                  >
                    {/* Yellow Target Point (nazhua concentric style) */}
                    <div className="relative flex items-center justify-center cursor-pointer">
                      {/* Outer pulse ripple */}
                      <span
                        className="absolute rounded-full border border-[#facc15] animate-ping pointer-events-none"
                        style={{
                          width: "18px",
                          height: "18px",
                          opacity: 0.65
                        }}
                      />
                      {/* Concentric outer ring */}
                      <span
                        className="absolute rounded-full border-[1.5px] border-[#facc15] pointer-events-none"
                        style={{
                          width: "13px",
                          height: "13px"
                        }}
                      />
                      {/* Core yellow dot */}
                      <span className="w-1.5 h-1.5 rounded-full bg-[#facc15] shadow-[0_0_6px_#facc15]" />
                    </div>

                    {/* Hover / Click Detail Popover */}
                    {isHovered && (
                      <div
                        className="absolute left-1/2 -translate-x-1/2 bottom-full mb-3 px-3.5 py-2.5 rounded-lg text-sm z-50 whitespace-nowrap"
                        style={{
                          background: "rgba(9, 18, 36, 0.96)",
                          border: "1px solid rgba(250, 204, 21, 0.4)",
                          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.7)",
                          color: "#e2e8f0"
                        }}
                      >
                        <div className="font-semibold text-[#facc15] mb-1.5 flex items-center gap-1.5 border-b border-white/10 pb-1">
                          <span>{loc.name}</span>
                          <span className="text-xs text-white/50">({loc.servers.length} 台设备)</span>
                        </div>
                        <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                          {loc.servers.map((s, idx) => (
                            <div key={idx} className="flex items-center gap-2 text-xs">
                              <span
                                className={`w-2 h-2 rounded-full ${s.node.online ? "bg-[#34d399]" : "bg-[#ef4444]"
                                  }`}
                              />
                              <span className="text-white/90">{s.displayName}</span>
                              <span className="text-white/40 text-[11px]">
                                {s.node.online ? "在线" : "离线"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Collision-free Tag Badge */}
                  <div
                    className="absolute px-2.5 py-0.5 rounded text-[13px] font-semibold whitespace-nowrap pointer-events-auto cursor-pointer transition-transform hover:scale-105 z-20"
                    style={{
                      left: `${labelLeftPct}%`,
                      top: `${labelTopPct}%`,
                      transform: "translate(-50%, -50%)",
                      background: "rgba(0, 0, 0, 0.88)",
                      color: "#ffffff",
                      border: isHovered
                        ? "1px solid rgba(250, 204, 21, 0.75)"
                        : "1px solid rgba(255, 255, 255, 0.22)",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.65)"
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveTooltipKey(isHovered ? null : loc.key);
                    }}
                    onMouseEnter={() => setActiveTooltipKey(loc.key)}
                    onMouseLeave={() => setActiveTooltipKey(null)}
                  >
                    {loc.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Keep export alias for backwards compatibility
export const ServerGlobe = ServerWorldMap;
