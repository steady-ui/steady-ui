import assets from '../generated/feedback-assets.generated.json'
import '../icons.css'

/** Shared original artwork, rather than separate approximations in each caller. */
export function CloseGlyph({decorative=true}:{decorative?:boolean}){
 return <svg aria-hidden={decorative} width="16" height="16" viewBox={assets.close.viewBox} dangerouslySetInnerHTML={{__html:assets.close.body}}/>
}
export function SearchGlyph(){
 return <svg aria-hidden="true" width="16" height="16" viewBox={assets.search.viewBox} fill="currentColor"><path d={assets.search.path} fill="currentColor" fillRule="evenodd" clipRule="evenodd"/></svg>
}

/** Original SVG paths for the primitives that render without the icon registry. */
const primitiveGlyphs = {
  alertTriangle: { fill: 'none', stroked: true, body: <>
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </> },
  calendar: { fill: 'currentColor', body: <path d="M19 11H5v7l.005.102A1 1 0 0 0 6 19h12a1 1 0 0 0 1-1v-7Zm0-4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v2h14V7Zm2 11a3 3 0 0 1-3 3H6a3 3 0 0 1-2.996-2.846L3 18V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 2 0v1h6V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v11Z" /> },
  calendarClock: { fill: 'none', stroked: true, body: <>
      <path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h5" />
      <path d="M17.5 17.5 16 16.3V14" />
      <circle cx="16" cy="16" r="6" />
    </> },
  check: { fill: 'currentColor', body: <path fillRule="evenodd" d="M18.063 5.674a1 1 0 0 1 .263 1.39l-7.5 11a1 1 0 0 1-1.533.143l-4.5-4.5a1 1 0 1 1 1.414-1.414l3.647 3.647 6.82-10.003a1 1 0 0 1 1.39-.263Z" clipRule="evenodd" /> },
  chevronDown: { fill: 'currentColor', body: <path fillRule="evenodd" d="M4.293 8.293a1 1 0 0 1 1.414 0L12 14.586l6.293-6.293a1 1 0 1 1 1.414 1.414l-7 7a1 1 0 0 1-1.414 0l-7-7a1 1 0 0 1 0-1.414Z" clipRule="evenodd" /> },
  chevronLeft: { fill: 'currentColor', body: <path fillRule="evenodd" d="M15.707 4.293a1 1 0 0 1 0 1.414L9.414 12l6.293 6.293a1 1 0 0 1-1.414 1.414l-7-7a1 1 0 0 1 0-1.414l7-7a1 1 0 0 1 1.414 0Z" clipRule="evenodd" /> },
  chevronRight: { fill: 'currentColor', body: <path fillRule="evenodd" d="M8.293 4.293a1 1 0 0 1 1.414 0l7 7a1 1 0 0 1 0 1.414l-7 7a1 1 0 0 1-1.414-1.414L14.586 12 8.293 5.707a1 1 0 0 1 0-1.414Z" clipRule="evenodd" /> },
  chevronUp: { fill: 'currentColor', body: <path fillRule="evenodd" d="M12 8a1 1 0 0 1 .707.293l7 7a1 1 0 0 1-1.414 1.414L12 10.414l-6.293 6.293a1 1 0 0 1-1.414-1.414l7-7A1 1 0 0 1 12 8Z" clipRule="evenodd" /> },
  circleAlert: { fill: 'none', stroked: true, body: <>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </> },
  closeBold: { fill: 'none', body: <path fillRule="evenodd" clipRule="evenodd" d="M5.83071 5.83077C6.33839 5.32309 7.16151 5.32309 7.66919 5.83077L12 10.1615L16.3307 5.83077C16.8384 5.32309 17.6615 5.32309 18.1692 5.83077C18.6769 6.33845 18.6769 7.16157 18.1692 7.66925L13.8384 12L18.1692 16.3308C18.6769 16.8385 18.6769 17.6616 18.1692 18.1693C17.6615 18.6769 16.8384 18.6769 16.3307 18.1693L12 13.8385L7.66919 18.1693C7.16151 18.6769 6.33839 18.6769 5.83071 18.1693C5.32303 17.6616 5.32303 16.8385 5.83071 16.3308L10.1615 12L5.83071 7.66925C5.32303 7.16157 5.32303 6.33845 5.83071 5.83077Z" fill="currentColor" /> },
  info: { fill: 'currentColor', body: <>
      <path d="M13 12a1 1 0 1 0-2 0v4a1 1 0 1 0 2 0v-4Zm-1-2.5A1.25 1.25 0 1 0 12 7a1.25 1.25 0 0 0 0 2.5Z" />
      <path fillRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2ZM4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0Z" clipRule="evenodd" />
    </> },
  star: { fill: 'none', body: <path fillRule="evenodd" clipRule="evenodd" d="M9.96751 2.23646C10.86 0.652956 13.1403 0.652948 14.0329 2.23645L16.169 6.02623C16.2165 6.11062 16.2984 6.17014 16.3934 6.1893L20.6578 7.04973C22.4396 7.40924 23.1442 9.57795 21.914 10.9161L18.9698 14.1188C18.9043 14.1901 18.873 14.2864 18.8841 14.3826L19.3836 18.7042C19.5922 20.5099 17.7474 21.8502 16.0946 21.0937L12.1389 19.2833C12.0508 19.243 11.9496 19.243 11.8615 19.2833L7.90578 21.0937C6.25295 21.8502 4.40814 20.5099 4.61683 18.7042L5.11628 14.3826C5.1274 14.2864 5.09611 14.1901 5.03054 14.1188L2.08634 10.9161C0.856146 9.57795 1.56079 7.40924 3.34261 7.04973L7.60698 6.1893C7.70194 6.17014 7.78387 6.11062 7.83143 6.02623L9.96751 2.23646ZM12.2906 3.21849C12.1631 2.99228 11.8373 2.99227 11.7098 3.21849L9.57373 7.00826C9.24076 7.59901 8.66727 8.01567 8.00255 8.1498L3.73817 9.01022C3.48363 9.06158 3.38297 9.37139 3.55871 9.56256L6.50291 12.7652C6.96185 13.2644 7.18091 13.9386 7.10305 14.6122L6.6036 18.9338C6.57379 19.1917 6.83733 19.3832 7.07345 19.2751L11.0291 17.4647C11.6458 17.1825 12.3546 17.1825 12.9712 17.4647L16.9269 19.2751C17.1631 19.3832 17.4266 19.1917 17.3968 18.9338L16.8973 14.6122C16.8195 13.9386 17.0385 13.2644 17.4975 12.7652L20.4417 9.56256C20.6174 9.3714 20.5168 9.06158 20.2622 9.01022L15.9978 8.1498C15.3331 8.01567 14.7596 7.59901 14.4266 7.00826L12.2906 3.21849Z" fill="currentColor" /> },
  starFilled: { fill: 'none', body: <path d="M14.0324 2.23639C13.1399 0.652889 10.8595 0.652893 9.96702 2.2364L7.83095 6.02617C7.78338 6.11056 7.70145 6.17008 7.60649 6.18924L3.34212 7.04967C1.56031 7.40918 0.855658 9.57789 2.08585 10.9161L5.03006 14.1187C5.09562 14.19 5.12691 14.2863 5.11579 14.3826L4.61634 18.7041C4.40765 20.5098 6.25246 21.8501 7.90529 21.0937L11.861 19.2832C11.9491 19.2429 12.0503 19.2429 12.1384 19.2832L16.0941 21.0937C17.747 21.8501 19.5918 20.5098 19.3831 18.7041L18.8836 14.3826C18.8725 14.2863 18.9038 14.19 18.9694 14.1187L21.9136 10.9161C23.1438 9.57789 22.4391 7.40918 20.6573 7.04967L16.3929 6.18924C16.298 6.17008 16.216 6.11056 16.1685 6.02617L14.0324 2.23639Z" fill="currentColor" /> },
  upload: { fill: 'none', stroked: true, body: <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </> },
  user: { fill: 'none', body: <path d="M12 4C10.3431 4 9 5.34315 9 7C9 8.65685 10.3431 10 12 10C13.6569 10 15 8.65685 15 7C15 5.34315 13.6569 4 12 4ZM7 7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7C17 9.76142 14.7614 12 12 12C9.23858 12 7 9.76142 7 7ZM12.0001 15C8.3441 15 5.5 17.7501 5.5 20.9999C5.5 21.5522 5.05228 21.9999 4.5 21.9999C3.94772 21.9999 3.5 21.5522 3.5 20.9999C3.5 16.5178 7.37176 13 12.0001 13C16.6283 13 20.5 16.5179 20.5 20.9999C20.5 21.5522 20.0523 21.9999 19.5 21.9999C18.9477 21.9999 18.5 21.5522 18.5 20.9999C18.5 17.7502 15.656 15 12.0001 15Z" fill="currentColor" /> },
  x: { fill: 'currentColor', body: <path fillRule="evenodd" d="M5.636 5.636a1 1 0 0 1 1.414 0l4.95 4.95 4.95-4.95a1 1 0 0 1 1.414 1.414L13.414 12l4.95 4.95a1 1 0 0 1-1.414 1.414L12 13.414l-4.95 4.95a1 1 0 0 1-1.414-1.414l4.95-4.95-4.95-4.95a1 1 0 0 1 0-1.414Z" clipRule="evenodd" /> },
  zoomIn: { fill: 'none', stroked: true, body: <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" x2="16.65" y1="21" y2="16.65" />
      <line x1="11" x2="11" y1="8" y2="14" />
      <line x1="8" x2="14" y1="11" y2="11" />
    </> },
  zoomOut: { fill: 'none', stroked: true, body: <>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" x2="16.65" y1="21" y2="16.65" />
      <line x1="8" x2="14" y1="11" y2="11" />
    </> },
}

const stroke = { stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function PrimitiveIcon({ name, size, className = '', 'data-half': half }: {
  name: keyof typeof primitiveGlyphs
  size: number
  className?: string
  'data-half'?: boolean
}) {
  const glyph = primitiveGlyphs[name]
  return <span className={`cx-icon-glyph ${className}`} style={{ width: size, height: size }} aria-hidden="true" data-half={half}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill={glyph.fill} focusable="false"
      {...('stroked' in glyph ? stroke : undefined)}>{glyph.body}</svg>
  </span>
}
