import mint from './assets/bac-ha.webp'
import java from './assets/sa-java.webp'
import tree from './assets/tram-tra.webp'

// wisp – pace: nhịp trôi, spread: độ xòe, power: độ đậm của làn hơi trong thẻ
export const products = [
  {
    id: 'bac-ha', name: 'Bạc hà', image: mint, size: [420, 746], volume: '10 ml',
    scent: 'The mát như lá bạc hà vừa vò nhẹ.',
    detail: 'Hương the rõ ngay từ đầu, rồi dịu dần, để lại chút ngọt mát của lá non.',
    wisp: { pace: 1.15, spread: 0.85, power: 1 }
  },
  {
    id: 'sa-java', name: 'Sả Java', image: java, size: [298, 1081], volume: '10 ml',
    scent: 'Hương sả ấm xen chút thanh của vỏ chanh.',
    detail: 'Mùi chanh thoảng qua trước, sau đó là hương sả xanh, ấm và hơi cay như khi đập dập một nhánh sả tươi.',
    wisp: { pace: 0.95, spread: 1, power: 1.1 }
  },
  {
    id: 'tram-tra', name: 'Tràm trà', image: tree, size: [526, 622], volume: '10 ml',
    scent: 'Hương lá tràm đậm, phảng phất mùi gỗ.',
    detail: 'Nốt thảo mộc hơi cay ở đầu hương nhường chỗ cho mùi gỗ khô nhẹ và chút the mát.',
    wisp: { pace: 0.75, spread: 1.15, power: 0.6 }
  }
]
