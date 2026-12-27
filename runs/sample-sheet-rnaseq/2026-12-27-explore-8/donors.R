# The six donors in plain R: the donor as a group, and as a quantity. Run in the tool's container, after cases.py and the tool (/w is its folder)
suppressMessages(library(DESeq2)); d <- '/w/cases/sim_donors_in_formula/'
s <- read.table(paste0(d,'sheet.tsv'),header=TRUE,sep='\t'); print(class(s$Replicate))
m <- sapply(0:11,function(k) read.delim(paste0(d,'c',k,'.dat'),row.names=1)[,1]); rownames(m)<-paste0('g',0:3999)
s$Condition <- relevel(factor(s$Condition),ref='wt'); real <- rownames(m) %in% paste0('g',0:299)
t <- read.delim(paste0(d,'out.tsv'),header=FALSE,row.names=1)[rownames(m),]
f <- function(what,s){ r <- results(DESeq(DESeqDataSetFromMatrix(m,s,~Replicate+Condition),quiet=TRUE),alpha=.1); k <- which(r$padj<.1&abs(r$log2FoldChange)>.5)
 cat(what,length(k),'listed,',sum(real[k]),'real, largest difference from the tool in log2FC',max(abs(r$log2FoldChange-t[,2]),na.rm=TRUE),'\n') }
g<-s; g$Replicate<-factor(g$Replicate); f('group',g); f('quantity',s)
