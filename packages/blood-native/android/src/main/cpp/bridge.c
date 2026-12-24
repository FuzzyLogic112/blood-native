#include <jni.h>
#include <stdint.h>

#include "../../../../ios/blood_app.h"

#define NAME(method) Java_dev_bloodnative_Blood_##method
#define BYTES(buffer) ((uint8_t *)(*env)->GetDirectBufferAddress(env, buffer))
#define SIZE(buffer) ((size_t)(*env)->GetDirectBufferCapacity(env, buffer))

JNIEXPORT jstring JNICALL NAME(hash)(JNIEnv *env, jobject self) {
  char text[65] = {0};
  bn_hash((uint8_t *)text, 64);
  return (*env)->NewStringUTF(env, text);
}

JNIEXPORT jstring JNICALL NAME(trap)(JNIEnv *env, jobject self) {
  const char *text = blood_last_trap_msg();
  return (*env)->NewStringUTF(env, text ? text : "no message");
}

JNIEXPORT jlong JNICALL NAME(open)(JNIEnv *env, jobject self, jobject out) {
  return bn_open(BYTES(out), SIZE(out));
}

JNIEXPORT jlong JNICALL NAME(step)(JNIEnv *env, jobject self, jlong lo, jlong hi, jobject input, jint length, jobject out) {
  return bn_step((uint32_t)lo, (uint32_t)hi, BYTES(input), (size_t)length, BYTES(out), SIZE(out));
}

JNIEXPORT jlong JNICALL NAME(rest)(JNIEnv *env, jobject self, jlong lo, jlong hi, jobject out) {
  return bn_rest((uint32_t)lo, (uint32_t)hi, BYTES(out), SIZE(out));
}

JNIEXPORT jlong JNICALL NAME(save)(JNIEnv *env, jobject self, jlong lo, jlong hi, jobject out) {
  return bn_save((uint32_t)lo, (uint32_t)hi, BYTES(out), SIZE(out));
}

JNIEXPORT jlong JNICALL NAME(load)(JNIEnv *env, jobject self, jlong lo, jlong hi, jobject input) {
  return bn_load((uint32_t)lo, (uint32_t)hi, BYTES(input), SIZE(input));
}

JNIEXPORT jlong JNICALL NAME(close)(JNIEnv *env, jobject self, jlong lo, jlong hi) {
  return bn_close((uint32_t)lo, (uint32_t)hi);
}
