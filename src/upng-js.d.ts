// upng-js 没有官方类型声明，这里只声明本项目用到的接口。
declare module 'upng-js' {
  interface UPNGImage {
    width: number;
    height: number;
    depth: number;
    ctype: number;
    frames: { rect: { x: number; y: number; width: number; height: number }; delay: number }[];
    data: Uint8Array;
  }

  const UPNG: {
    /**
     * 把若干帧的 RGBA 像素合成 PNG/APNG。
     * @param imgs 每帧像素的 ArrayBuffer（RGBA，8bit/通道）
     * @param w 宽
     * @param h 高
     * @param cnum 颜色数：0=无损，>0=有损时允许的颜色数（如 256）
     * @param dels 每帧延迟（毫秒）
     */
    encode(imgs: ArrayBuffer[], w: number, h: number, cnum: number, dels?: number[]): ArrayBuffer;
    decode(buffer: ArrayBuffer): UPNGImage;
  };

  export default UPNG;
}
