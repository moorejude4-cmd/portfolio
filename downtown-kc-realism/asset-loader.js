import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';

// Use one transcoder worker for a sequential batch. Do not retain it during play.
export async function withModels(renderer,work){
  const loader=new GLTFLoader();
  if(!renderer){
    // SoftwareView has no GPU formats. Skip Basis images before allocating a decoder.
    loader.register(parser=>({
      name:'KHR_texture_basisu',
      loadTexture(i){
        return parser.json.textures[i].extensions?.KHR_texture_basisu ? Promise.resolve(null) : null;
      }
    }));
    return work(loader);
  }
  const {KTX2Loader}=await import('./vendor/tiles.js');
  const basis=new KTX2Loader().setTranscoderPath('./vendor/basis/').setWorkerLimit(1);
  try{
    loader.setKTX2Loader(basis.detectSupport(renderer));
    return await work(loader);
  }finally{
    basis.dispose();
  }
}
export const loadModel=(renderer,url)=>withModels(renderer,loader=>loader.loadAsync(url));
