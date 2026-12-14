import {describe,it,expect} from 'vitest'
import {steps,growth,rank} from '@/linger/rank'
describe('Tigrocat',()=>{
 it('changes only on crossing a boundary',()=>{
  steps.forEach((value,i)=>{
   expect(rank(value)).toBe(i+1)
   if(i) expect(rank(value-1)).toBe(i)
  })
  expect([12000,24000,36000,48000].map(rank)).toEqual([5,7,8,10])
 })
 it('adds effects at quarters and resets them on level-up',()=>{
  expect([0,24,25,49,50,74,75,99,100].map(x=>growth(x).stage)).toEqual([0,0,1,1,2,2,3,3,0])
  expect(growth(7850)).toMatchObject({stage:1,percent:40,left:4150})
  expect(growth(48000)).toMatchObject({n:10,left:0,percent:100})
 })
})
