import {deflateSync,crc32} from 'node:zlib'
import {writeFileSync} from 'node:fs'
// Pixel icon for the 64px world list. Hand-placed pixels are doubled.
const size=64, pixels=Buffer.alloc(64*(64*3+1))
function rect(x,y,w,h,c) {
  for(let i=x*2;i<(x+w)*2;i++)for(let j=y*2;j<(y+h)*2;j++) {
    if(i<0||i>=size||j<0||j>=size)continue
    pixels.writeUIntBE(c,(size*3+1)*j+i*3+1,3)
  }
}
const ink=0x202346,white=0xfffeec,sky=0x3da9ea,base=0x315caa,gold=0xffcb38,sun=0xffec73,shade=0xe77223
rect(0,0,32,32,base);rect(0,3,32,26,0x387bce);rect(0,8,32,16,sky)
for(const [x,y] of [[0,15],[24,19],[3,23]]){
 rect(x-2,y,10,3,0x7fdcf1);rect(x,y-2,4,3,0x7fdcf1)
 rect(x,y-2,4,1,0xd5fffa);rect(x+4,y,3,1,0xd5fffa)
}
for(const [x,y] of [[5,5],[27,7],[4,20],[25,24]]){
 rect(x,y-1,1,3,white);rect(x-1,y,3,1,white)
}
for(const x of [4,20]){
 rect(x,9,8,7,ink);rect(x+2,16,6,2,ink)
 rect(x+1,10,6,4,gold);rect(x+2,11,4,3,ink);rect(x+2,15,5,1,shade)
}
rect(12,19,8,6,ink);rect(14,19,4,6,shade);rect(15,20,2,4,gold)
rect(8,25,16,4,ink);rect(10,23,12,3,ink);rect(11,24,10,1,sun)
rect(9,26,14,2,0x83433a);rect(13,26,6,2,gold)
rect(7,6,18,5,ink);rect(8,10,16,6,ink);rect(9,16,14,2,ink);rect(11,18,10,2,ink)
rect(8,7,16,2,sun);rect(9,10,14,5,shade);rect(10,15,12,2,shade);rect(12,17,8,2,shade)
rect(9,10,12,4,gold);rect(10,14,10,2,gold);rect(12,16,6,2,gold)
rect(9,7,6,1,white);rect(10,10,2,4,sun);rect(11,14,1,1,sun)
rect(15,10,2,6,0xbd5224);rect(13,12,6,2,0xbd5224);rect(15,12,2,2,white)
function int(n){let x=Buffer.alloc(4);x.writeUInt32BE(n);return x}
function chunk(type,data){let b=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([int(data.length),b,int(crc32(b))])}
const image=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(size),int(size),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])
writeFileSync('out/pack.png',image)
