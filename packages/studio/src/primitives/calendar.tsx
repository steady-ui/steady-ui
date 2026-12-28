import { useSteadyText } from '../tokens/locale'
import { useSteadyConfig } from '../tokens/provider'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {DateTime} from 'luxon'
import {CalendarDate,getLocalTimeZone,today as localToday} from '@internationalized/date'
import './forms.css'

export interface SteadyCalendarProps {value:CalendarDate|null;onChange:(date:CalendarDate)=>void;min?:CalendarDate;max?:CalendarDate;locale?:string}
const asDate=(value:CalendarDate)=>DateTime.utc(value.year,value.month,value.day)
const weekLabels=['日','一','二','三','四','五','六']
const previousPath='M15.707 4.293a1 1 0 0 1 0 1.414L9.414 12l6.293 6.293a1 1 0 0 1-1.414 1.414l-7-7a1 1 0 0 1 0-1.414l7-7a1 1 0 0 1 1.414 0Z'
const nextPath='M8.293 4.293a1 1 0 0 1 1.414 0l7 7a1 1 0 0 1 0 1.414l-7 7a1 1 0 0 1-1.414-1.414L14.586 12 8.293 5.707a1 1 0 0 1 0-1.414Z'
// bZJh.F / bZJh.z. CalendarDate is the existing public value adapter; date
// arithmetic and locale formatting use the original independent Luxon engine.
export function SteadyCalendar({value,onChange,min,max,locale:override}:SteadyCalendarProps){
  const translate = useSteadyText()
 const { locale: inherited, messages, timeZone } = useSteadyConfig()
 const locale = override ?? inherited
 const today=asDate(localToday(timeZone ?? getLocalTimeZone())),selected=value?asDate(value):undefined
 const minimum=min?asDate(min):undefined,maximum=max?asDate(max):undefined
 const preferred=selected??today
 const initial=minimum&&preferred<minimum?minimum:maximum&&preferred>maximum?maximum:preferred
 const [view,setView]=useState(()=>({date:initial,position:0,revision:0})),[slides,setSlides]=useState([{date:initial,position:0}])
 const container=useRef<HTMLDivElement>(null),valueKey=value?.toString(),previousValue=useRef(valueKey)
 const [height,setHeight]=useState(224),[transitionReady,setTransitionReady]=useState(false)
 if(minimum&&maximum&&minimum>maximum)throw Error('DatePicker error: `min` date must be on or before the `max` date')
 useEffect(()=>{
  if(previousValue.current===valueKey)return
  previousValue.current=valueKey
  if(selected&&!view.date.hasSame(initial,'month')){
   setView(previous=>({date:initial,position:0,revision:previous.revision+1}));setSlides([{date:initial,position:0}])
  }
 },[valueKey,selected,initial,view.date])
 useEffect(()=>{
  setSlides(previous=>previous.some(slide=>slide.date.hasSame(view.date,'month'))?previous:[...previous,{date:view.date,position:view.position}])
  const timeout=setTimeout(()=>setSlides([{date:view.date,position:view.position}]),400)
  return()=>clearTimeout(timeout)
 },[view])
 useLayoutEffect(()=>{
  const frame=requestAnimationFrame(()=>{
   const month=container.current?.querySelector<HTMLElement>(`[data-month="${view.date.toFormat('yyyy-MM')}"]`)
   if(month)setHeight(month.clientHeight)
   requestAnimationFrame(()=>setTransitionReady(true))
  })
  return()=>cancelAnimationFrame(frame)
 },[view,slides])
 const changeMonth=(offset:number)=>setView(previous=>({...previous,date:previous.date.plus({months:offset}),position:previous.position+offset}))
 const canPrevious=!minimum||minimum.toMillis()<view.date.startOf('month').toMillis(),canNext=!maximum||view.date.endOf('month').toMillis()<maximum.toMillis()
 const chinese=locale?.split('-')[0]==='zh'
 const button=(offset:number,disabled:boolean)=><button className="cx-calendar-button" type="button" data-color="secondary" data-variant="ghost" data-pill="" data-size="sm" data-gutter-size="2xs" data-icon-size="sm" disabled={disabled} aria-disabled={disabled} tabIndex={disabled?-1:undefined} data-disabled={disabled?'':undefined} aria-label={locale === inherited ? (offset < 0 ? messages.previousMonth : messages.nextMonth) : (offset < 0 ? (chinese ? translate('Previous month', '上个月') : 'Previous month') : (chinese ? translate('Next month', '下个月') : 'Next month'))} onClick={()=>changeMonth(offset)}><span className="cx-calendar-button-inner"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" clipRule="evenodd" d={offset<0?previousPath:nextPath}/></svg></span></button>
 return <div className="cx-calendar" key={view.revision}><div ref={container} className="cx-calendar-container" style={{height,transition:transitionReady?'height 0.25s var(--cubic-move)':undefined}}>
  <div className="cx-calendar-previous">{button(-1,!canPrevious)}</div><div className="cx-calendar-next">{button(1,!canNext)}</div>
  <div className="cx-calendar-range" style={{transform:`translate(${-view.position*242}px, 0)`}}>{slides.map(({date,position})=>{
   const start=date.startOf('month'),days=[...Array.from({length:start.weekday%7},()=>null),...Array.from({length:date.daysInMonth??31},(_,day)=>start.plus({days:day}))]
   const active=date.hasSame(view.date,'month')
   const labels=locale&&!chinese?weekLabels.map((_,day)=>DateTime.utc(2024,1,7).plus({days:day}).setLocale(locale).toLocaleString({calendar:'gregory',weekday:'short'})):weekLabels
   return <div key={date.toFormat('yyyy-MM')} data-calendar data-month={date.toFormat('yyyy-MM')} data-exiting={active?undefined:''} inert={!active} className="cx-calendar-month" style={{left:position*242}}>
    <p className="cx-calendar-month-label" aria-live="polite">{(locale?start.setLocale(locale):start).toLocaleString({calendar:'gregory',month:'long',year:'numeric'})}</p>
    <div className="cx-calendar-week">{labels.map(label=><div className="cx-calendar-day-label" key={label}>{label}</div>)}</div>
    {Array.from({length:Math.ceil(days.length/7)},(_,week)=><div className="cx-calendar-week" key={week}>{days.slice(week*7,week*7+7).map((day,index)=>{
     const allowed=day&&(!minimum||day>=minimum)&&(!maximum||day<=maximum)
     const isSelected=!!(allowed&&selected&&day.hasSame(selected,'day')),isToday=day?.hasSame(today,'day')
     return <div className="cx-calendar-day" data-is-selected={isSelected?'':undefined} key={index}>{day&&<button type="button" className="cx-calendar-day-button" disabled={!allowed} aria-pressed={isSelected} aria-current={isToday?'date':undefined} data-picker-focus={active&&allowed&&day.hasSame(initial,'day')?true:undefined} onClick={()=>onChange(new CalendarDate(day.year,day.month,day.day))}>{day.day}{isToday&&<span className="cx-calendar-today"/>}</button>}</div>
    })}</div>)}
   </div>
  })}</div>
 </div></div>
}
