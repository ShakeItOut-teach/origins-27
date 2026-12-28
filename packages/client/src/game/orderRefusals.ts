import { createContext } from "react";
import { neverRefused } from "./orderQueue";
import type { ListenRefusals } from "./orderQueue";

export const OrderRefusals = createContext<ListenRefusals>(neverRefused);
