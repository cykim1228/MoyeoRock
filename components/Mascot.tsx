/**
 * 광고가 막혔을 때 광고 칸과 같은 크기(728×90 / 320×100)로 보여주는 그림.
 * 회색 바탕에 짠짠 마스코트 소금통이 "ZZAN !" 하고 외친다. 글은 넣지 않는다.
 * 그림 원본은 짠허브 mascot/zzan-shaker-blocked.svg (색 있는 마스코트는 mascot/zzan-shaker.svg).
 * 바탕색은 app/globals.css 의 .zz-mascot.
 */
export function MascotSpot() {
  return (
    <div className="zz-mascot w-[320px] h-[100px] md:w-[728px] md:h-[90px] max-w-full grid place-items-center rounded-xl">
      <svg viewBox="0 0 210 90" role="img" aria-label="ZZAN!" focusable="false" className="h-[84px] md:h-[78px] w-auto">
        <g transform="translate(6 2) scale(.72)">
          <g transform="rotate(14 60 66)">
            <path d="M38 52h44l5 46a8 8 0 0 1-8 9H41a8 8 0 0 1-8-9z" fill="#cfcfcf" />
            <path d="M35 80h50l2 18a8 8 0 0 1-8 9H41a8 8 0 0 1-8-9z" fill="#f2f2f2" />
            <path d="M36 30h48a6 6 0 0 1 6 6v16H30V36a6 6 0 0 1 6-6z" fill="#6a6a6a" />
            <g fill="#f2f2f2">
              <circle cx="48" cy="38" r="2.2" />
              <circle cx="60" cy="38" r="2.2" />
              <circle cx="72" cy="38" r="2.2" />
              <circle cx="54" cy="45" r="2.2" />
              <circle cx="66" cy="45" r="2.2" />
            </g>
            <path d="M44 66h11M65 66h11" stroke="#555" strokeWidth="4" strokeLinecap="round" />
            <circle cx="50" cy="70.5" r="2.8" fill="#555" />
            <circle cx="71" cy="70.5" r="2.8" fill="#555" />
            <ellipse cx="60" cy="81" rx="4.5" ry="3.8" fill="#555" />
          </g>
          <g fill="#f2f2f2" stroke="#6a6a6a" strokeWidth="2.2">
            <rect x="88" y="18" width="7" height="7" rx="1.5" transform="rotate(20 91 21)" />
            <rect x="100" y="30" width="6" height="6" rx="1.5" transform="rotate(-12 103 33)" />
            <rect x="96" y="8" width="5" height="5" rx="1.2" />
          </g>
        </g>
        <path
          d="M112 20h80a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10h-74l-13 9 5-12a10 10 0 0 1-8-10V30a10 10 0 0 1 10-10z"
          fill="#f6f6f6"
          stroke="#6a6a6a"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <text x="152" y="50" textAnchor="middle" fontSize="22" fontWeight="800" letterSpacing="1" fill="#555">
          ZZAN !
        </text>
      </svg>
    </div>
  );
}
