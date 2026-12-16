sed -i 's/currentUser?.uid/currentUser?.id?.toString()/g' components/GlobalSupportWidget.tsx
sed -i 's/<LiveChatManagerNew \/>/<LiveChatManagerNew onClose={() => setIsOpen(false)} \/>/g' components/GlobalSupportWidget.tsx
sed -i 's/{ date: new Date().toISOString(), by: currentUser?.name || '\''User'\'', message: msg }/{ timestamp: new Date().toISOString(), author: currentUser?.name || '\''User'\'', message: msg }/g' components/GlobalSupportWidget.tsx
