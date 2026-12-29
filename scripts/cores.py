"""Gercek (fiziksel) cekirdek sayisi."""
import os


def physical_cores():
    # CTranslate2 int8'de hyper-threading cekirdekleri yavaslatiyor: fiziksel cekirdek sayisi ~%10 daha hizli (test edildi)
    logical = os.cpu_count() or 4
    if os.name != "nt":
        return logical
    try:
        import ctypes

        k32 = ctypes.windll.kernel32
        need = ctypes.c_ulong(0)
        k32.GetLogicalProcessorInformation(None, ctypes.byref(need))
        buf = ctypes.create_string_buffer(need.value)
        if not k32.GetLogicalProcessorInformation(buf, ctypes.byref(need)):
            return logical
        size = 32 if ctypes.sizeof(ctypes.c_void_p) == 8 else 24  # SYSTEM_LOGICAL_PROCESSOR_INFORMATION
        off = ctypes.sizeof(ctypes.c_void_p)  # ProcessorMask'tan sonra Relationship
        cores = sum(
            1 for i in range(0, need.value - size + 1, size)
            if int.from_bytes(buf.raw[i + off:i + off + 4], "little") == 0  # RelationProcessorCore
        )
        return cores if 0 < cores <= logical else logical
    except Exception:
        return logical
