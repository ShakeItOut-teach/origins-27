export interface DeviceAgent {
  readonly userAgent: string;
  readonly maxTouchPoints: number;
}

export const isIphoneOrIpad = ({ userAgent, maxTouchPoints }: DeviceAgent): boolean =>
  /iphone|ipad|ipod/i.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
