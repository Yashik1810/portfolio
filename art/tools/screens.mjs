// Pictures that the scene's own displays show.
import sharp from 'sharp';const T=process.env.ART_WORK+'/art/tex/',R=new URL('../../assets/scene/',import.meta.url).pathname;
for(const [n,w]of[['code',760],['panel',480],['lamp',560],['shopnav',1000],['shophead',800],['shopcopy',800],['shopbtn',460],['mail',640],['wall',1024]]){const i=await sharp(T+n+'.png').resize(w).flatten({background:'#000'}).webp({quality:84,effort:6}).toFile(R+'screen-'+n+'.webp');console.log(n,i.width,i.height,i.size>>10,'KB')}
