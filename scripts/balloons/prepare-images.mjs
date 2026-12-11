// Encode generated transparent PNGs as cropped, responsive WebP assets.
// Usage: node scripts/balloons/prepare-images.mjs /absolute/path/to/manifest.json
// Manifest entries: { name: "360" | "0" ... "7", path: "/generated/source.png" }.
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
const files=JSON.parse(await readFile(process.argv[2],'utf8'));
const sizes={};
for(const file of files){
  const {data,info}=await sharp(file.path).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let left=info.width,top=info.height,right=0,bottom=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>4){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  const extract={left,top,width:right-left+1,height:bottom-top+1};
  if(file.name==='360'){
    for(const width of [800,1600]){
      const result=await sharp(file.path).extract(extract).resize({width}).webp({quality:87,alphaQuality:100,effort:6}).toFile(`public/media/balloons/360-gold-${width}.webp`);
      console.log('360',width,result);
    }
  }else{
    const result=await sharp(file.path).extract(extract).resize({height:320}).webp({quality:87,alphaQuality:100,effort:6}).toFile(`public/media/balloons/digit-${file.name}.webp`);
    sizes[file.name]={width:result.width,height:result.height};
    console.log(file.name,result);
  }
}
await writeFile('src/components/balloon-image-sizes.json',JSON.stringify(sizes,null,2)+'\n');
