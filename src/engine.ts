/** Runs in a pipe-only CLI worker, or in the browser when opened without the native shell.
 * The fixed playbook deliberately has no access to files, network, login state, or a shell. */
export type Envelope={role:'grok'|'dot'|'gemini',query:string,context:string,prior:string[],final:boolean,
 deliver?:string[],skip?:boolean,check?:{items:string[],missing:string[]}}
export function reply({role,query:q,context,prior,final,deliver,skip,check}:Envelope){
 if(check)return check.missing.length?'I’ve seen it against the payroll“'+check.missing.join('”“')+'”. We’ll make it later. ':'I’ve seen the cross-checking list, '+check.items.length+' It’s all there. '+({grok:'Check the source of the time code before it is accepted. ',dot:'Please confirm the length of the film and the frame before it is taken. ',gemini:'Please confirm that there are no unverified figures in the text before you take them. '})[role]
 const subject=q.replace(/^Please update the previous edition: .*\n+/,'').replace(/^@?(Grok Bot|Hope|Haki)[, ,: : ]*/i,'').trim()
 const known=subject+' '+context
 const first=prior.map(p=>p.split('\n')[0]?.slice(0,50)).filter(Boolean)
 const group=first.length?(final?'Two comments, two points to be kept together. \n'+first.map(line=>'· '+line).join('\n')+'\n\nFinal recommendations\n':'It’s a combination of the last round“'+first.at(-1)+'”, '):''
 const closing=final?'\nFirst 15 Second sample, head, cover and target account. ':''
 let idea=''
 if(/^(Hello|Hello|hi\b|hello\b|Who are you|Let me introduce you|Good morning)/i.test(subject))
 idea=({dot:'I’m Hopper’s local presentation table, and I’m gonna be the shattering trumpet. I can pick the headlines together or see how this week’s show is over. ',grok:'I am Grok Bot take care of the B Stand down. You want to talk about Mid-jungle or change the first edition?',gemini:'I’m the local Hakimi presentation, for Little Red. I can try ”Give me three glitters.””. '})[role]
 else if(role==='grok'&&/The boss has confirmed the choice/.test(subject)){
  const title=subject.match(/The boss has confirmed the choice“([^”]+)”/)?.[1]||'Selection of the current topic'
  const lens=/Support value/.test(title)?'Two frames before and after the extraction of support, check for lost and lost by line of action and resources. ':/Not in the riverway/.test(title)?'Make a mark at the fork. Please choose the route. The assumed route will be a push, then back to the original. ':/An eye/.test(title)?'Revert the game by the player’s vision, then cut the global map, and don’t guess the game for the player. ':/Who’s in command/.test(title)?'Match the field route with the middle route, and mark the moment of the simultaneous shift. Leave the commanding officer in question without voice. ':'The river of the deer, six seconds back, and keep the small maps and lines. '
  idea='“'+title+'”'+lens+'You need the original playback and the time code. You can check the beginning. '
 }
 else if(/Data|Weekly reports|Report|Over|Progress|This week|This week/.test(subject))
 idea=({dot:'In the weekly, the twitching sub-number is finished 43.1%, Play average 8.6 Seconds. I’ll separate the two frames and leave no judgment on which version to choose when there is no sample for the same cycle. ',grok:'B Stand close 7 Chile 48,290, Net increase 286 Fans. Three retunes, the audience most often asks about the first swim. It’s suggested that we start with a two-view version. ',gemini:'RedNote is close 7 The sky example is exposed 35,126, Collection 1,256. Next one I suggest is a light-spot map, so that users can take a screenshot. '})[role]
 else if(/Mid-jungle|First show|Support|Swim|Lines of arms/.test(known)&&/Start|Opening|Video|First show|Pitch/.test(subject)&&!/Three/.test(subject))
 idea=({grok:'Why don’t you take the line out of the Chinese line six seconds before the fight? Set the course and then synchronize the two routes back. Check the original time code before the clip is cut. ',dot:'The first two seconds, we’ll put the river on the cross, fold it up, ”Rewind it back.” 6 ”Sec.” And then we’ll turn the first turn against the same time frame. ',gemini:'I suggest that the cover should only ask ”Who moves first?”. '})[role]
 else if(/Shorter|Streamlining|Shortening|Shorter|One word/.test(subject))
 idea=({dot:'“Look at this light. Guess how many lights?”',grok:'“Six seconds before the fight. Who’s going to start?”',gemini:'“A light, a light of metal. ”'})[role]
 else if(/Pitch|A few titles|Three|3 items|Trends/.test(subject))
 idea=({dot:'① Metals appear from the dark  ② The first and the tail frames are seamlessly connected  ③ The same Halo, three different shifts. Try the third one first. Three seconds to see the difference. ',grok:'① Who left mid first?  ② First support is for a few waves?  ③ You can fold the two tracks and watch the show. Check the original playbacks and then judge. ',gemini:'I’ll give you three lessons. \n① A lamp that shows high metal light\n② How do you put the reflector paper on\n③ Lock exposure with a cell phone and film moving patterns'})[role]
 else if(/Cover|Title|Script|Publish/.test(subject))
 idea=({dot:'Use the ring to approach a complete frame to make the cover, and keep the right white. The title can be used to say, ”How does this light turn?”?”',grok:'B The title suggests ”Who started the first support?” The cover covers two routes and a time code, so don’t give results. ',gemini:'The little red book can be used to ”a light that shows a metal sense, and the light bits end.”. '})[role]
 else if(/Return|Modify|Use|Video|Start|Opening|Version|Halo|Mid-jungle|First show|Brew light|Academy/.test(known))
 idea=({dot:/Use B|Micro-Range/.test(q)?'B The editions are for metal light first, 0.8 The second pulls out the full picture. Leave a second to see the contours and then go to the class. ':'I’ll try first A The first frame sees the full halo and then pushs to reflect the details. If you want to stay on the hold, B The release can be released half a second later. ',grok:/Metal|Halo|Brew light/.test(known)?'I suggest we look at it first, then cut it to the overhead. B The station version leaves a few more failures, explaining why the high light is broken. ':'The first thing you can do is ask, ”Why doesn’t the Bottler even want to play six seconds before the fight?” And then you can put back two routes in sync. Check the time code. ',gemini:'First, you put the end effect, second one shows the location of the light and the cell phone, and third gives the exposure parameters. Only one light and the metal contour are left on the cover. '})[role]
 else if(context)idea='This round can see“'+context.slice(0,62)+'”. Suggested“'+subject.slice(0,35)+'”Split into a comparable change, retain the original, compare the two versions first. '
 else idea='Copy that“'+subject.slice(0,56)+'”. This is a local presentation. I can try to get a question, a film, a title, or a weekly report. If you need to discuss specifics, select it in the shared range. '
 const body=group+idea+closing
 if(!deliver?.length)return body
 // Answer item by item, as the ticket asks. The test switch leaves the last one out.
 const more=(name:string)=>/Materials/.test(name)?({grok:'Original playback, time code and two-way perspective. ',dot:'Two pieces of engineering files and a statement of the music authorization. ',gemini:'Live photos of the lightspace and exposure parameters. '})[role]
  :/Time/.test(name)?'The sample was given the same day). ':/It’s changed/.test(name)?'Adjust the frame and rhythm to the selected version examples). '
  :/Confirm/.test(name)?'What frame does it use to form a film. ':/Next/.test(name)?'Second edition of comments received. ':'Let me show you a copy first, then we’ll change it. '
 const list=skip&&deliver.length>1?deliver.slice(0,-1):deliver
 return list.map((name,i)=>name+': '+(i?more(name):body)).join('\n')
}
export const chunks=(str:string)=>str.match(/[\s\S]{1,5}/gu)||[]
