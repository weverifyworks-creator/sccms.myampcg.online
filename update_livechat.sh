sed -i 's/interface LiveChatManagerNewProps {/interface LiveChatManagerNewProps {\n  isEmbedded?: boolean;/g' components/LiveChatManagerNew.tsx
sed -i 's/const LiveChatManagerNew: React.FC<LiveChatManagerNewProps> = ({ onClose }) => {/const LiveChatManagerNew: React.FC<LiveChatManagerNewProps> = ({ onClose, isEmbedded }) => {/g' components/LiveChatManagerNew.tsx
