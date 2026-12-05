/** Typed date payload; keep the existing display string for legacy columns. */
export function importantDatesPayload(value){
 if(!value?.trim())return [];
 const types=['Birthday','Marriage Anniversary','Engagement Anniversary','Work Anniversary','Custom Date'];
 return value.split('\n').filter(line=>line.trim()).map(line=>{const match=line.match(/^(.*): (\d{4}-\d{2}-\d{2})$/);if(!match)throw Error('Check the important dates before saving.');const title=match[1].trim();return {type:types.includes(title)?title:'Custom Date',label:types.includes(title)?'':title,date:match[2]};});
}
