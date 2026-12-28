import type {ComponentProps} from 'react'
import '../generated/range-styles.generated.css'

/** Studio range slider primitive shared with appearance contrast controls. */
export function SourceRange({className,...props}:ComponentProps<'input'>){
 return <input className={['cx-range',className].filter(Boolean).join(' ')} {...props} type="range"/>
}
