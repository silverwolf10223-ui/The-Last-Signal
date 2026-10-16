// The Last Signal: free on-device text generation via llama.cpp (upstream is fetched for Android builds).
// A small Qwen2.5 Instruct GGUF model is downloaded separately with the player's permission.
#include <jni.h>
#include <algorithm>
#include <mutex>
#include <string>
#include <vector>
#include <memory>
#include "llama.h"

static std::mutex g_modelMutex;
static llama_model *g_model=nullptr;
static std::string g_path;
static bool g_init=false;

static std::string asString(JNIEnv *env,jstring value) {
 if(!value)return {};
 const char *utf=env->GetStringUTFChars(value,nullptr);
 if(!utf)return {};
 std::string out(utf);env->ReleaseStringUTFChars(value,utf);return out;
}
static std::string run(const std::string &path, const std::string &prompt,int maxTokens){
 std::lock_guard<std::mutex> guard(g_modelMutex);
 if(!g_init){llama_backend_init();g_init=true;}
 if(!g_model||g_path!=path){
  if(g_model){llama_model_free(g_model);g_model=nullptr;}
  auto params=llama_model_default_params(); params.n_gpu_layers=0;params.use_extra_bufts=false;
  g_model=llama_model_load_from_file(path.c_str(),params);
  if(!g_model){g_path.clear();return "ERROR: Unable to load local AI model. Check memory and try again.";}
  g_path=path;
 }
 auto cparams=llama_context_default_params();
 cparams.n_ctx=2048;
 cparams.n_batch=256;
 cparams.n_ubatch=256;
 cparams.n_threads=2;
 cparams.n_threads_batch=2;
 llama_context *ctx=llama_init_from_model(g_model,cparams);
 if(!ctx)return "ERROR: Not enough memory to start local AI.";
 const llama_vocab *vocab=llama_model_get_vocab(g_model);
 std::vector<llama_token> tokens(2048);
 int n=llama_tokenize(vocab,prompt.c_str(),(int)prompt.size(),tokens.data(),(int)tokens.size(),true,true);
 if(n<=0||n>1750){llama_free(ctx);return "ERROR: Story context is too long for local AI.";}
 // llama_batch_get_one automatically manages positions for the single sequence.
 bool ok=true;
 for(int i=0;i<n;i+=256){
  auto batch=llama_batch_get_one(tokens.data()+i,std::min(256,n-i));
  if(llama_decode(ctx,batch)!=0){ok=false;break;}
 }
 if(!ok){llama_free(ctx);return "ERROR: Local AI could not process the story.";}
 auto sp=llama_sampler_chain_default_params();
 llama_sampler *sampler=llama_sampler_chain_init(sp);
 llama_sampler_chain_add(sampler,llama_sampler_init_top_k(40));
 llama_sampler_chain_add(sampler,llama_sampler_init_top_p(0.9f,1));
 llama_sampler_chain_add(sampler,llama_sampler_init_temp(0.72f));
 llama_sampler_chain_add(sampler,llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
 std::string result;
 maxTokens=std::clamp(maxTokens,32,300);
 for(int i=0;i<maxTokens;i++){
  llama_token tok=llama_sampler_sample(sampler,ctx,-1);
  if(llama_vocab_is_eog(vocab,tok))break;
  char buf[512];int piece=llama_token_to_piece(vocab,tok,buf,sizeof(buf),0,false);
  if(piece>0){result.append(buf,piece);}
  auto batch=llama_batch_get_one(&tok,1);
  if(llama_decode(ctx,batch)!=0)break;
 }
 llama_sampler_free(sampler);
 llama_free(ctx);
 if(result.empty())return "ERROR: Local AI returned an empty answer.";
 return result;
}
extern "C" JNIEXPORT jstring JNICALL
Java_com_lastsignal_story_MainActivity_nativeGenerate(JNIEnv *env,jclass,jstring path,jstring prompt,jint maxTokens){
 try { std::string out=run(asString(env,path),asString(env,prompt),(int)maxTokens);return env->NewStringUTF(out.c_str()); }
 catch(const std::exception &e){return env->NewStringUTF("ERROR: Local AI encountered a native engine error.");}
 catch(...){return env->NewStringUTF("ERROR: Local AI crashed while generating.");}
}
