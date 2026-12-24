#pragma once

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

uint32_t bn_hash(uint8_t *out, size_t length);
uint32_t bn_open(uint8_t *out, size_t length);
uint32_t bn_step(uint32_t lo, uint32_t hi, const uint8_t *input, size_t input_length, uint8_t *out, size_t length);
uint32_t bn_rest(uint32_t lo, uint32_t hi, uint8_t *out, size_t length);
uint32_t bn_save(uint32_t lo, uint32_t hi, uint8_t *out, size_t length);
uint32_t bn_load(uint32_t lo, uint32_t hi, const uint8_t *input, size_t length);
uint32_t bn_close(uint32_t lo, uint32_t hi);

const char *blood_last_trap_msg(void);

#ifdef __cplusplus
}
#endif
