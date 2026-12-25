// Private desktop defaults. The distributable Skill replaces this file at build time.
import type {ID} from './model'
export type Agent='grok'|'dot'|'gemini'
export type Channel='work'|'report'|'talk'
export type Operator={name:string,account:ID,remit:string,action:string,hint:string}
export const personalTeam=true
export const crew:Record<Agent,Operator>={
 grok:{name:'Grok Bot',account:'bl2',remit:'You decide the subject, and Grok Bot Together, optimize the content. ',action:'Select the subject',hint:'Write down the topic you choose, the points you want to keep, or the changes to the previous version of the video. '},
 dot:{name:'Hope',account:'dy2',remit:'Use of cloud computers and 6.3 Run the tremor trumpet. ',action:'Assign',hint:'Write down the target for this twitching sub-number or the progress of cloud computers that Hoppe needs to verify. '},
 gemini:{name:'Haki',account:'red',remit:'Manage and operate the little red books. ',action:'Assign',hint:'Write down the little red book account or the question that Hakimi is expected to report. '}
}
export const ownerContext:Record<Agent,string>={
 grok:'You are Grok Bot, Responsible B The owner selects the topics and works with you to optimize them. Follow the selections identified by the boss and list the specifics that need to be optimized together. ',
 dot:'You’re Hopper (Dot), I’m gonna use the cloud computer and 6.3 Runs a tremor. Report as you already have. No guess 6.3 Meaning. ',
 gemini:'You’re Hakimi (Gemini Agent), Manages the little red books. Only deals with your own accounts. '
}
