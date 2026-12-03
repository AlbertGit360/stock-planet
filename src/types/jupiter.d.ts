// Minimal typing for the Jupiter Plugin script (https://plugin.jup.ag/plugin-v1.js).
interface JupiterFormProps {
  swapMode?: "ExactInOrOut" | "ExactIn" | "ExactOut";
  initialAmount?: string;
  initialInputMint?: string;
  initialOutputMint?: string;
  fixedAmount?: boolean;
  fixedMint?: string;
}

interface JupiterInit {
  displayMode: "integrated" | "widget" | "modal";
  integratedTargetId?: string;
  formProps?: JupiterFormProps;
  containerStyles?: Record<string, string>;
  containerClassName?: string;
  defaultExplorer?: "Solana Explorer" | "Solscan" | "Solana Beach" | "SolanaFM";
  onSuccess?: (r: { txid: string }) => void;
}

interface Window {
  Jupiter?: { init: (props: JupiterInit) => void; close?: () => void };
}
