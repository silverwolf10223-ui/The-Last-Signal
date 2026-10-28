#include <jni.h>
#include <stdint.h>
#include <vector>
#include "stable-diffusion.h"

extern "C" JNIEXPORT jbyteArray JNICALL
Java_com_lastsignal_story_NightFallImageBridge_nativeGenerate(
 JNIEnv* env,jclass,jstring modelPath,jstring prompt,jlong seed){
 if(!modelPath||!prompt)return nullptr;
 const char* model=env->GetStringUTFChars(modelPath,nullptr);
 const char* text=env->GetStringUTFChars(prompt,nullptr);
 if(!model||!text){
  if(model)env->ReleaseStringUTFChars(modelPath,model);
  if(text)env->ReleaseStringUTFChars(prompt,text);
  return nullptr;
 }
 sd_ctx_params_t contextParams{};
 sd_ctx_params_init(&contextParams);
 contextParams.model_path=model;
 contextParams.n_threads=4;
 contextParams.enable_mmap=true;
 contextParams.flash_attn=true;
 sd_ctx_t* context=new_sd_ctx(&contextParams);
 jbyteArray output=nullptr;
 if(context){
  sd_img_gen_params_t params{};
  sd_img_gen_params_init(&params);
  params.prompt=text;
  params.negative_prompt="blurry, text, watermark, logo, bad anatomy";
  params.width=512;
  params.height=512;
  params.batch_count=1;
  params.sample_params.sample_steps=1;
  params.sample_params.guidance.txt_cfg=1.0f;
  params.sample_params.sample_method=sd_get_default_sample_method(context);
  params.sample_params.scheduler=sd_get_default_scheduler(context,params.sample_params.sample_method);
  params.seed=static_cast<int64_t>(seed);
  sd_image_generation_result_t* result=nullptr;
  if(generate_image(context,&params,&result)&&result&&result->count>0){
   const sd_image_t& picture=result->items[0].image;
   const size_t pixels=static_cast<size_t>(picture.width)*picture.height;
   if(picture.data&&picture.width==512&&picture.height==512&&(picture.channel==3||picture.channel==4)){
    std::vector<uint8_t> rgb(pixels*3);
    for(size_t i=0;i<pixels;i++){
     rgb[i*3]=picture.data[i*picture.channel];
     rgb[i*3+1]=picture.data[i*picture.channel+1];
     rgb[i*3+2]=picture.data[i*picture.channel+2];
    }
    output=env->NewByteArray(static_cast<jsize>(rgb.size()));
    if(output)env->SetByteArrayRegion(output,0,static_cast<jsize>(rgb.size()),reinterpret_cast<const jbyte*>(rgb.data()));
   }
  }
  if(result)free_sd_image_generation_result(result);
  free_sd_ctx(context);
 }
 env->ReleaseStringUTFChars(modelPath,model);
 env->ReleaseStringUTFChars(prompt,text);
 return output;
}