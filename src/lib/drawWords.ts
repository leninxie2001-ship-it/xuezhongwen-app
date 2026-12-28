import type { Course } from './data';

// Words for "Draw and guess", by course: things and actions that can be drawn with a finger, written as in the word
// lists. Words that are not in the lists are left out when the game starts.
const LISTS: Record<Course, string> = {
  zh: `
人,家,狗,猫,吃,喝,米饭,水,茶,苹果,水果,杯子,菜,衣服,钱,书,桌子,椅子,坐,看,听,写,睡觉,电脑,打电话,电影,电视,下雨,冷,热,大,小,学校,医院,医生,出租车,飞机
门,手机,眼睛,鱼,船,洗,笑,走,女人,男人,孩子,高,长,生日,咖啡,考试,雪,报纸,机场,踢,牛奶,自行车,鸡蛋,游泳,跳舞,生病,累,教室,手表,跑步,西瓜,房间,票
花,马,脸,照片,结婚,画,哭,脚,腿,鞋,树,草,鸟,云,河,灯,礼物,太阳,月亮,糖,公园,花园,骑,包,楼,啤酒,蛋糕,碗,地铁,厨房,耳朵,鼻子,头发,洗澡,地图,帽子,裤子,裙子,衬衫,眼镜,伞,图书馆,超市,电梯,面包,冰箱,空调,香蕉,葡萄,果汁,盘子,筷子,铅笔,黑板,发烧,胖,瘦,饿,生气,害怕,奶奶,爷爷,洗手间
嘴,火,桥,墙,刀,梦,猪,躺,抱,圆,肚子,地球,汤,森林,海洋,钥匙,沙发,窗户,镜子,狮子,老虎,猴子,盒子,瓶子,饼干,巧克力,袜子,毛巾,牙膏,握手,散步,打针,理发,警察,护士,网球,乒乓球,羽毛球,加油站,叶子,洗衣机,堵车,西红柿,饺子,信用卡,笔记本
唱,火车,高铁,公交车,篮球,足球,球,笔,床,手,头,口,肉,包子,雨,风,山,海,星星,春天,冬天,房子,牙,牙刷,鸡,牛,羊,大熊猫,相机,行李,箱子,书包,红绿灯
心,钢琴,吉他,龙,蛇,兔子,大象,乌龟,蝴蝶,蜜蜂,救护车,机器人,剪刀,梯子,日历,钟,键盘,鼠标,气球,蜡烛,灯笼,风筝,帐篷,火锅,月饼,婴儿,国王,公主
`,
  en: `
baby,man,woman,boy,girl,teacher,doctor,eat,drink,sleep,read,write,listen,rice,bread,egg,meat,fish,apple,vegetable,breakfast,water,tea,coffee,milk,juice,cup,house,kitchen,bathroom,door,window,table,chair,bed,key,school,book,pen,money,bag,shirt,shoe,coat,hat,bus,train,car,plane,street,hotel,hospital,airport,sun,rain,snow,music,walk,swim,hot,cold,happy,big,small
cook,fruit,dumpling,supermarket,taxi,sit,computer,cat,dog,laugh,eye,ticket,wash,birthday,notebook,basketball,cloudy,soccer,ball,run,hand,bird,grandma,grandpa,subway,pants,boat,newspaper,spring,winter,raincoat,sea,mountain,ice,horse,face,suitcase,camera,zoo,chicken,cow,sheep,photo,cry,garden,leg,jump,climb,tree,hair,gift,driver,painter,tooth,toothbrush,river,grass,beer,cake,bowl,ear,map,library,elevator,moon,dress,banana,umbrella,pencil,blackboard,mouth,sofa,tennis,bottle,badminton,dictionary,spoon,cloud,nose,grape,fire,piano,knife,chef,singer,soup,bridge,chocolate,bear,forest,nurse,plant,mirror,tiger,towel,cookie,tomato,village,jacket,sweater,watch,toilet,wine,arm,volleyball,printer,dance,star,wall,wedding,glass,lock,duck,stone,toy,snake,orange,battery,desert,lake,brain,calendar,ring,smile,lion,island,princess,prince,mouse,bone,candy,wheel,king,clock,beach,temple,diamond,button,kiss,bell,truck,plate,rose,suit,knee,neck,museum,factory,farm,bucket,box,chain
elephant,monkey,rabbit,bee,butterfly,ant,motorcycle,ambulance,watermelon,potato,corn,fork,pot,candle,drum,balloon,tent,robot,lightning,scarf,necklace,pillow,carpet,curtain,farmer,finger,foot,tongue,beard,soap,keyboard,envelope,backpack,ruler,pill,shell,basket,rope
shark,wolf,rocket,pear,peach,scissors,hammer,waterfall,rainbow,comb,microphone,injection,sneeze,tunnel,nest,anchor,dragon
`,
  es: `
comer,beber,dormir,ducharse,escuchar,leer,escribir,caminar,la familia,el niño,la niña,el profesor,el médico,el arroz,el pan,el huevo,la carne,el pescado,la fruta,la manzana,la verdura,el desayuno,el agua,el té,el café,la leche,el zumo,el restaurante,el vaso,la casa,la cocina,el baño,la puerta,la ventana,la mesa,la silla,la cama,la llave,la escuela,el libro,el bolígrafo,el teléfono,el móvil,el ordenador,la foto,la bolsa,el dinero,la camisa,el zapato,el abrigo,el autobús,el tren,el coche,el avión,la calle,el hotel,el hospital,el aeropuerto,el sol,llover,el frío,el calor,la música,feliz,grande,pequeño
el perro,el gato,la lluvia,cantar,el cine,el taxi,conducir,cocinar,la taza,el supermercado,la mano,la cabeza,el fútbol,el edificio,el ojo,la medicina,el cumpleaños,el metro,la abuela,correr,bailar,la pelota,volar,la mochila,el baloncesto,la farmacia,el pájaro,dibujar,el mundo,la cara,el mar,el río,la boca,la cámara,la carta,la fiesta,el verano,el pie,el parque,el pelo,triste,la luna,la biblioteca,el regalo,el viento,el invierno,la tarjeta,el periódico,el mapa,el árbol,la primavera,el caballo,el jardín,la montaña,el barco,la cerveza,llorar,el hielo,la botella,la bicicleta,el corazón,el fuego,el vino,la caja,la planta,la basura,el puente,la carretera,la luz,la policía,el azúcar
la rosa,la hoja,la estrella,la nube,la isla,el desierto,el bosque,el lago,la piedra,el oso,el tigre,la oveja,la gallina,el plátano,la naranja,el tomate,la sopa,el helado,el pastel,el chocolate,el cuchillo,la cuchara,el paraguas,el piano,el rey,el príncipe,el museo,la oreja,el diente,el dedo,el brazo,la pierna,el espejo,el sofá,la escalera,la pared,el lápiz,la pizarra,el cuaderno,el diccionario,la maleta,el semáforo,el pintor,el cantante,la boda,la bebida,el tenis,nadar,saltar,subir,la sal
la playa,el elefante,el mono,el conejo,el cerdo,el pato,la serpiente,la mariposa,el ratón,el lobo,la uva,la sandía,la galleta,el plato,el reloj,la corbata,el anillo,el juguete,el globo,el robot,la princesa,el templo,el hueso,el armario,la toalla,la bandera,la moto,la rueda,la ambulancia,el cocinero,el beso,el teclado
la abeja,la hormiga,la tortuga,el tiburón,el tenedor,el tambor,la muñeca,la rodilla,el jabón,la almohada,el martillo,la cuerda,el camión,el cohete,pescar,la vela,el micrófono
`,
};
const split = (x: string) => x.trim().split(/[,\n]/);
export const DRAW: Record<Course, string[]> = { zh: split(LISTS.zh), en: split(LISTS.en), es: split(LISTS.es) };
